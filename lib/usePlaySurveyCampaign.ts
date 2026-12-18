'use client';

import { useEffect, useState } from 'react';
import {
  campaignEndpoint,
  campaignRemaining,
  parseCampaign,
  type CampaignStatus,
} from './play-survey';

const recheckInterval = 60_000;
const requestTimeout = 8_000;

export function usePlaySurveyCampaign() {
  const [status, setStatus] = useState<CampaignStatus>({ state: 'checking' });

  useEffect(() => {
    let current: CampaignStatus = { state: 'checking' };
    let stopped = false;
    let pending: AbortController | undefined;
    let expiryTimer: number | undefined;

    function update(next: CampaignStatus) {
      if (stopped) return;
      current = next;
      setStatus(next);
      window.clearTimeout(expiryTimer);
      if (next.state === 'active') {
        const delay = Math.min(
          2_147_483_647,
          Math.max(0, Math.ceil(campaignRemaining(next.campaign))),
        );
        expiryTimer = window.setTimeout(recheck, delay);
      }
    }

    async function recheck() {
      if (current.state === 'active' && campaignRemaining(current.campaign) <= 0) {
        update({ state: 'inactive' });
      }
      if (pending || stopped) return;

      const controller = new AbortController();
      pending = controller;
      const start = performance.now();
      const timeout = window.setTimeout(() => controller.abort(), requestTimeout);

      try {
        const response = await fetch(campaignEndpoint, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Campaign lookup failed');
        const payload: unknown = await response.json();
        const now = performance.now();
        update(parseCampaign(payload, Date.now(), now, now - start));
      } catch {
        update({ state: 'unavailable' });
      } finally {
        window.clearTimeout(timeout);
        pending = undefined;
      }
    }

    function onResume() {
      if (document.visibilityState === 'visible') void recheck();
    }

    void recheck();
    const interval = window.setInterval(onResume, recheckInterval);
    window.addEventListener('pageshow', onResume);
    window.addEventListener('focus', onResume);
    document.addEventListener('visibilitychange', onResume);

    return () => {
      stopped = true;
      pending?.abort();
      window.clearInterval(interval);
      window.clearTimeout(expiryTimer);
      window.removeEventListener('pageshow', onResume);
      window.removeEventListener('focus', onResume);
      document.removeEventListener('visibilitychange', onResume);
    };
  }, []);

  return status;
}
