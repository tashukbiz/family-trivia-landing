import { describe, expect, it } from 'vitest';
import { hostedSurveyUrl, lastEntryDate, parseCampaign, surveySource } from './play-survey';

const open = {
  active: true,
  id: 'test-play-survey',
  formUrl: 'https://example.invalid/form',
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
        formUrl: open.formUrl,
        endsAt: new Date(open.endsAt),
        expiresAt: 97_200,
        expiresAtMonotonic: 9_000,
        countries: ['AU', 'US'],
        rules: open.rules,
        privacy: open.privacy,
      },
    });
  });

  it('shows only the last date anywhere on Earth without a clock or January rollover', () => {
    expect(lastEntryDate(new Date('2027-01-01T12:00:00Z'))).toBe('31 December 2026');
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

  it.each(['', 'http://example.invalid', 'javascript:void(0)', 'https://user:pw@example.invalid'])(
    'keeps unsafe or missing form URLs out of the announcement (%s)', formUrl => {
      expect(parseCampaign({ ...open, formUrl }, 0, 0, 0)).toEqual({ state: 'unavailable' });
    },
  );

  it('only forwards a known source and preserves the provider’s URL', () => {
    expect(hostedSurveyUrl(open.formUrl + '?lang=en', '?source=app&email=name@example.com'))
      .toBe('https://example.invalid/form?lang=en&source=app');
  });
});
