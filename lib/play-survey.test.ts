import { describe, expect, it } from 'vitest';
import { campaign, hostedSurveyUrl, isCampaignOpen, lastEntryDate, surveySource } from './play-survey';

describe('static giveaway', () => {
  it('opens on publication without waiting for a start date', () => {
    expect(isCampaignOpen(Date.parse('2026-12-17T00:00:00Z'))).toBe(true);
  });

  it('shows the last date without a time', () => {
    expect(lastEntryDate(campaign.endsAt)).toBe('31 December 2026');
  });

  it('closes only after December ends everywhere on Earth', () => {
    const end = Date.parse('2027-01-01T12:00:00Z');
    expect(isCampaignOpen(end - 1)).toBe(true);
    expect(isCampaignOpen(end)).toBe(false);
    expect(isCampaignOpen(end + 1)).toBe(false);
  });

  it('lists the eligible countries once each', () => {
    expect(campaign.countries).toHaveLength(185);
    expect(new Set(campaign.countries).size).toBe(185);
    expect(campaign.countries).toEqual(expect.arrayContaining(['AU', 'GB', 'US']));
  });

  it.each(['BR', 'CN', 'JP', 'RU', 'KR', 'VN'])('excludes %s', code => {
    expect(campaign.countries).not.toContain(code);
  });

  it('only accepts single allowlisted source values', () => {
    expect(surveySource('?source=facebook')).toBe('facebook');
    expect(surveySource('?source=app&source=tiktok')).toBe('web');
    expect(surveySource('?source=unknown')).toBe('web');
    expect(surveySource('')).toBe('web');
  });

  it('links directly to the MailerLite share page without forwarding personal data', () => {
    const share = 'https://preview.mailerlite.io/forms/2875629/207183586479048511/share';
    expect(hostedSurveyUrl('')).toBe(share + '?source=web');
    expect(hostedSurveyUrl('?source=app&email=name@example.com')).toBe(share + '?source=app');
  });
});
