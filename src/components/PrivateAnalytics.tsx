'use client';

// Vercel page-view analytics with the query string removed. Search addresses
// look like /search?cancerType=Breast+Cancer&zip=71101, which is health and
// location detail our Privacy Policy says we do not record.

import { Analytics } from '@vercel/analytics/next';

export default function PrivateAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: event.url.split(/[?#]/)[0] })} />;
}
