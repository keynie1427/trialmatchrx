// src/lib/matcherAccess.ts — server only.
// Who is calling a Trial Matcher API: our own server jobs (cron secret) or an
// invited, active user signed in with two-step verification.

import { NextRequest } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/lib/firebaseAdmin';
import { assertSecondFactor } from '@/lib/serverMfa';
import { currentTrialId } from '@/lib/trialMatcherData';

export type MatcherCaller =
  | { kind: 'internal' }
  | { kind: 'user'; email: string; role: string; assignedTrialId: string | null };

export async function getMatcherCaller(req: NextRequest): Promise<MatcherCaller | null> {
  const header = req.headers.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  const secret = process.env.CRON_SECRET;
  if (secret && header === `Bearer ${secret}`) return { kind: 'internal' };
  try {
    const decoded = await getAdminAuth().verifyIdToken(header.slice(7));
    assertSecondFactor(decoded);
    if (!decoded.email) return null;
    const email = decoded.email.toLowerCase();
    const doc = await getAdminDb().collection('trial_matcher_users').doc(email).get();
    const data = doc.data();
    if (!doc.exists || !data || data.active === false) return null;
    return {
      kind: 'user',
      email,
      role: data.role ?? 'crc',
      assignedTrialId: data.assignedTrialId ? currentTrialId(data.assignedTrialId) : null,
    };
  } catch {
    return null;
  }
}

/** Header our own server code uses to call /api/trial-matcher/patients. */
export function internalHeaders(): Record<string, string> {
  return { Authorization: `Bearer ${process.env.CRON_SECRET ?? ''}` };
}
