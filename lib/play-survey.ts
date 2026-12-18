// Published with GitHub Pages. No API, start date or subscriber data is needed.
export const campaign = {
  enabled: true,
  // This is MailerLite's public Share URL for the standard form.
  formUrl: 'https://preview.mailerlite.io/forms/2875629/207183586479048511/share',
  // Exclusive cutoff at midnight after December 31 in UTC−12.
  endsAt: new Date('2027-01-01T00:00:00-12:00'),
  countries: [
    'AE', 'AG', 'AI', 'AL', 'AM', 'AO', 'AR', 'AT', 'AU', 'AW', 'AZ', 'BA',
    'BB', 'BD', 'BE', 'BF', 'BG', 'BH', 'BJ', 'BM', 'BN', 'BO', 'BS', 'BT',
    'BW', 'BY', 'BZ', 'CA', 'CD', 'CF', 'CG', 'CH', 'CI', 'CL', 'CM', 'CO',
    'CR', 'CV', 'CY', 'CZ', 'DE', 'DJ', 'DK', 'DM', 'DO', 'DZ', 'EC', 'EE',
    'EG', 'ER', 'ES', 'ET', 'FI', 'FJ', 'FM', 'FR', 'GA', 'GB', 'GD', 'GE',
    'GH', 'GI', 'GM', 'GN', 'GR', 'GT', 'GW', 'GY', 'HK', 'HN', 'HR', 'HT',
    'HU', 'ID', 'IE', 'IL', 'IN', 'IQ', 'IS', 'IT', 'JM', 'JO', 'KE', 'KG',
    'KH', 'KM', 'KN', 'KW', 'KY', 'KZ', 'LA', 'LB', 'LC', 'LI', 'LK', 'LR',
    'LT', 'LU', 'LV', 'LY', 'MA', 'MC', 'MD', 'ME', 'MG', 'MK', 'ML', 'MM',
    'MN', 'MO', 'MR', 'MS', 'MT', 'MU', 'MV', 'MW', 'MX', 'MY', 'MZ', 'NA',
    'NE', 'NG', 'NI', 'NL', 'NO', 'NP', 'NR', 'NZ', 'OM', 'PA', 'PE', 'PG',
    'PH', 'PK', 'PL', 'PT', 'PW', 'PY', 'QA', 'RO', 'RS', 'RW', 'SA', 'SB',
    'SC', 'SE', 'SG', 'SI', 'SK', 'SL', 'SM', 'SN', 'SO', 'SR', 'ST', 'SV',
    'SZ', 'TC', 'TD', 'TG', 'TH', 'TJ', 'TM', 'TN', 'TO', 'TR', 'TT', 'TW',
    'TZ', 'UA', 'UG', 'US', 'UY', 'UZ', 'VA', 'VC', 'VE', 'VG', 'VU', 'WS',
    'XK', 'YE', 'ZA', 'ZM', 'ZW',
  ],
  rules: 'Family Trivia giveaway • Enter by 31 December 2026. Adults aged 18 or over in the listed markets can enter once by completing the player survey about a game they played. No purchase required. We will draw one winner at random from eligible completed surveys and contact them by email. The prize is 12 months of Family Trivia free. Odds depend on the number of eligible entries. Apple and Google do not sponsor, administer or participate in this giveaway.',
  privacy: 'MailerLite collects your responses and sends your entry confirmation for Family Trivia. We use your email to contact you if you win and your answers to learn who plays, why and when. Please leave out names and identifying details about children. Marketing emails are optional. Your choice does not affect your entry.',
};

export function isCampaignOpen(now = Date.now()): boolean {
  return campaign.enabled && now < campaign.endsAt.getTime();
}

const sources = ['app', 'instagram', 'facebook', 'tiktok', 'youtube', 'web'] as const;
type Source = (typeof sources)[number];

export function surveySource(search: string): Source {
  const values = new URLSearchParams(search).getAll('source');
  return values.length === 1
    ? sources.find((source) => source === values[0]) ?? 'web'
    : 'web';
}

const calendar = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'Etc/GMT+12' });
export function lastEntryDate(endsAt: Date): string {
  return calendar.format(endsAt.getTime() - 1);
}

// Never pass personal data or arbitrary query parameters to the survey provider.
export function hostedSurveyUrl(search: string): string {
  const url = new URL(campaign.formUrl);
  url.searchParams.set('source', surveySource(search));
  return url.href;
}
