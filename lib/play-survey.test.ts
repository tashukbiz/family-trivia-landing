import { describe, expect, it } from 'vitest';
import { buildCampaignEntry, parseCampaign, surveySource } from './play-survey';

const open = {
  active: true,
  id: 'test-play-survey',
  serverNow: '2026-12-18T00:00:00Z',
  endsAt: '2026-12-18T00:00:08Z',
  countries: ['AU', 'BR', 'CN', 'JP', 'RU', 'KR', 'VN', 'US', 'AU'],
  rules: 'Rules and prize value',
  privacy: 'Privacy notice',
};

describe('play survey availability', () => {
  it('uses server time and elapsed request time, independent of the browser clock', () => {
    expect(parseCampaign(open, 90_000, 1_800, 800)).toEqual({
      state: 'active',
      campaign: {
        id: 'test-play-survey',
        endsAt: new Date(open.endsAt),
        expiresAt: 97_200,
        expiresAtMonotonic: 9_000,
        countries: ['AU', 'US'],
        rules: open.rules,
        privacy: open.privacy,
      },
    });
  });

  it('closes unavailable and expired campaigns', () => {
    expect(parseCampaign({ active: false }, 0, 0, 0)).toEqual({ state: 'inactive' });
    expect(parseCampaign(open, 0, 8_000, 8_000)).toEqual({ state: 'inactive' });
    expect(parseCampaign({ ...open, countries: ['BR'] }, 0, 0, 0)).toEqual({ state: 'inactive' });
  });

  it('fails closed on incomplete or malformed active settings', () => {
    expect(parseCampaign({ ...open, endsAt: 'bad' }, 0, 0, 0)).toEqual({ state: 'unavailable' });
    expect(parseCampaign({ ...open, rules: '' }, 0, 0, 0)).toEqual({ state: 'unavailable' });
    expect(parseCampaign({ ...open, countries: ['Australia'] }, 0, 0, 0)).toEqual({ state: 'unavailable' });
  });
});

describe('play survey entries', () => {
  it('only accepts single allowlisted source values', () => {
    expect(surveySource('?source=facebook')).toBe('facebook');
    expect(surveySource('?source=app&source=tiktok')).toBe('web');
    expect(surveySource('?source=unknown')).toBe('web');
    expect(surveySource('')).toBe('web');
  });

  it('maps survey answers and alternate installer to the submission contract', () => {
    const fields = new FormData();
    fields.set('adult', 'on');
    fields.set('accepted', 'on');
    fields.set('email', ' adult@example.com ');
    fields.set('country', 'AU');
    fields.set('age', 'Prefer not to say');
    fields.set('role', 'Grandparent');
    fields.set('someoneElse', 'on');
    fields.set('occasion', ' On a road trip. ');
    fields.append('players', 'Other adults');
    fields.append('players', 'Kids aged 6–12');
    fields.set('style', 'One person read aloud');
    fields.set('suggestion', '   ');

    const expected = {
      campaignId: 'test-play-survey',
      kind: 'survey',
      adult: true,
      accepted: true,
      email: 'adult@example.com',
      country: 'AU',
      source: 'app',
      answers: {
        age: 'Prefer not to say',
        role: 'Grandparent',
        reason: 'Someone else installed it.',
        occasion: 'On a road trip.',
        players: ['Other adults', 'Kids aged 6–12'],
        style: 'One person read aloud',
      },
    };
    expect(buildCampaignEntry(fields, 'test-play-survey', 'survey', '?source=app')).toEqual(expected);
    expect(buildCampaignEntry(fields, 'test-play-survey', 'draw', '?source=app')).not.toHaveProperty('answers');
  });
});
