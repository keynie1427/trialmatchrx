'use client';

// Page-view analytics that never record what someone searched for. Search
// addresses look like /search?cancerType=Breast+Cancer&zip=71101, which is health
// and location detail our Privacy Policy says we do not record. Campaign tags
// (utm_*) are the one thing kept, so we can tell which post brought a visit.

import { useEffect } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { trackEvent } from '@/lib/analytics';

function campaignTagsOnly(address: string): string {
  const url = new URL(address);
  Array.from(url.searchParams.keys()).forEach((k) => {
    if (!k.startsWith('utm_')) url.searchParams.delete(k);
  });
  url.hash = '';
  return url.toString();
}

export default function PrivateAnalytics() {
  // Umami is set to ignore the query string, so send campaign visits as an event.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const source = p.get('utm_source');
    if (!source) return;
    const send = () =>
      trackEvent('campaign_visit', {
        source,
        campaign: p.get('utm_campaign') ?? undefined,
        content: p.get('utm_content') ?? undefined,
      });
    let tries = 0;
    const timer = setInterval(() => {
      if ((window as any).umami || ++tries > 20) {
        clearInterval(timer);
        send();
      }
    }, 250);
    return () => clearInterval(timer);
  }, []);

  return <Analytics beforeSend={(event) => ({ ...event, url: campaignTagsOnly(event.url) })} />;
}
