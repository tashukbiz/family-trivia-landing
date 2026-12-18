const campaignApiBase =
  process.env.NEXT_PUBLIC_CAMPAIGN_API_URL?.replace(/\/+$/, '') ||
  'https://api.familytrivia.app';

export const campaignEndpoint = `${campaignApiBase}/v1/campaign`;

export interface ActiveCampaign {
  id: string;
  formUrl: string;
  endsAt: Date;
  expiresAt: number;
  expiresAtMonotonic: number;
  countries: string[];
  rules: string;
  privacy: string;
}

export type CampaignStatus =
  | { state: 'checking' | 'inactive' | 'unavailable' }
  | { state: 'active'; campaign: ActiveCampaign };

const sources = ['app', 'instagram', 'facebook', 'tiktok', 'youtube', 'web'] as const;
type Source = (typeof sources)[number];

export function surveySource(search: string): Source {
  const values = new URLSearchParams(search).getAll('source');
  return values.length === 1
    ? sources.find((source) => source === values[0]) ?? 'web'
    : 'web';
}

export function parseCampaign(
  payload: unknown,
  now: number,
  monotonicNow: number,
  requestDuration: number,
): CampaignStatus {
  if (!payload || typeof payload !== 'object' || !('active' in payload)) {
    return { state: 'unavailable' };
  }
  if (payload.active === false) return { state: 'inactive' };
  if (payload.active !== true) return { state: 'unavailable' };

  const { id, formUrl, endsAt, serverNow, countries, rules, privacy } = payload as Record<string, unknown>;
  if (
    typeof formUrl !== 'string' || !URL.canParse(formUrl) ||
    typeof id !== 'string' || !id.trim() ||
    typeof endsAt !== 'string' || typeof serverNow !== 'string' ||
    !Array.isArray(countries) ||
    !countries.every((country) => typeof country === 'string' && /^[A-Z]{2}$/.test(country)) ||
    typeof rules !== 'string' || !rules.trim() ||
    typeof privacy !== 'string' || !privacy.trim()
  ) {
    return { state: 'unavailable' };
  }

  const hosted = new URL(formUrl);
  if (hosted.protocol !== 'https:' || hosted.username || hosted.password) return { state: 'unavailable' };
  const end = new Date(endsAt);
  const remaining = end.getTime() - Date.parse(serverNow) - requestDuration;
  if (!Number.isFinite(remaining)) return { state: 'unavailable' };

  const eligibleCountries = [...new Set<string>(countries)].filter((country) => !['BR', 'CN', 'JP', 'RU', 'KR', 'VN'].includes(country));
  if (remaining <= 0 || eligibleCountries.length === 0) return { state: 'inactive' };

  return {
    state: 'active',
    campaign: {
      id,
      formUrl: hosted.href,
      endsAt: end,
      expiresAt: now + remaining,
      expiresAtMonotonic: monotonicNow + remaining,
      countries: eligibleCountries,
      rules,
      privacy,
    },
  };
}

// The exclusive deadline is midnight after the final day in UTC−12.
const calendar = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'Etc/GMT+12' });
export function lastEntryDate(endsAt: Date): string {
  return calendar.format(endsAt.getTime() - 1);
}

export function campaignRemaining(campaign: ActiveCampaign): number {
  return Math.min(
    campaign.expiresAt - Date.now(),
    campaign.expiresAtMonotonic - performance.now(),
  );
}

// Never pass personal data or arbitrary query parameters to the survey provider.
export function hostedSurveyUrl(formUrl: string, search: string): string {
  const url = new URL(formUrl);
  url.searchParams.set('source', surveySource(search));
  return url.href;
}
