'use client';

import { useSyncExternalStore } from 'react';
import { campaign, isCampaignOpen } from './play-survey';

function subscribe(onChange: () => void) {
  let timer: number;
  function refresh() {
    window.clearTimeout(timer);
    const remaining = campaign.endsAt.getTime() - Date.now();
    if (remaining > 0) {
      timer = window.setTimeout(refresh, Math.min(remaining, 2_147_483_647));
    }
    onChange();
  }

  refresh();
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', refresh);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('pageshow', refresh);
    window.removeEventListener('focus', refresh);
    document.removeEventListener('visibilitychange', refresh);
  };
}

// Don't bake an open giveaway into the static HTML after it expires.
export function usePlaySurveyCampaign() {
  return useSyncExternalStore(subscribe, isCampaignOpen, () => null);
}
