const campaignApiBase =
  process.env.NEXT_PUBLIC_CAMPAIGN_API_URL?.replace(/\/+$/, '') ||
  'https://api.familytrivia.app';

export const campaignEndpoint = `${campaignApiBase}/v1/campaign`;

export interface ActiveCampaign {
  id: string;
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

export interface SurveyAnswers {
  age: string;
  role: string;
  reason: string;
  occasion: string;
  players: string[];
  style: string;
  suggestion?: string;
}

export interface CampaignEntry {
  campaignId: string;
  kind: 'survey' | 'draw';
  adult: boolean;
  accepted: boolean;
  email: string;
  country: string;
  source: Source;
  answers?: SurveyAnswers;
}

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

  const { id, endsAt, serverNow, countries, rules, privacy } = payload as Record<string, unknown>;
  if (
    typeof id !== 'string' || !id.trim() ||
    typeof endsAt !== 'string' || typeof serverNow !== 'string' ||
    !Array.isArray(countries) ||
    !countries.every((country) => typeof country === 'string' && /^[A-Z]{2}$/.test(country)) ||
    typeof rules !== 'string' || !rules.trim() ||
    typeof privacy !== 'string' || !privacy.trim()
  ) {
    return { state: 'unavailable' };
  }

  const end = new Date(endsAt);
  const remaining = end.getTime() - Date.parse(serverNow) - requestDuration;
  if (!Number.isFinite(remaining)) return { state: 'unavailable' };

  const eligibleCountries = [...new Set<string>(countries)].filter((country) => !['BR', 'CN', 'JP', 'RU', 'KR', 'VN'].includes(country));
  if (remaining <= 0 || eligibleCountries.length === 0) return { state: 'inactive' };

  return {
    state: 'active',
    campaign: {
      id,
      endsAt: end,
      expiresAt: now + remaining,
      expiresAtMonotonic: monotonicNow + remaining,
      countries: eligibleCountries,
      rules,
      privacy,
    },
  };
}

export function campaignRemaining(campaign: ActiveCampaign): number {
  return Math.min(
    campaign.expiresAt - Date.now(),
    campaign.expiresAtMonotonic - performance.now(),
  );
}

export function buildCampaignEntry(
  data: FormData,
  campaignId: string,
  kind: CampaignEntry['kind'],
  search: string,
): CampaignEntry {
  const value = (name: string) => String(data.get(name) ?? '').trim();
  const entry: CampaignEntry = {
    campaignId,
    kind,
    adult: data.has('adult'),
    accepted: data.has('accepted'),
    email: value('email'),
    country: value('country'),
    source: surveySource(search),
  };

  if (kind === 'survey') {
    const suggestion = value('suggestion');
    entry.answers = {
      age: value('age'),
      role: value('role'),
      reason: data.has('someoneElse') ? 'Someone else installed it.' : value('reason'),
      occasion: value('occasion'),
      players: data.getAll('players').map(String),
      style: value('style'),
      ...(suggestion ? { suggestion } : {}),
    };
  }

  return entry;
}
