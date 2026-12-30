// src/lib/aiGuard.ts — server only.
//
// The AI routes work without signing in, so each one checks here first.
// Without this, anyone could script them and run up the Anthropic bill.
//   • requests must come from our own site
//   • request bodies are size-capped
//   • each visitor gets an hourly allowance, and the whole site a daily one
//
// Counters live in Firestore (collection: ai_rate_limits) so they hold across
// serverless instances. If Firestore can't be reached, an in-memory counter
// takes over. IP addresses are stored only as a keyed hash.
//
// Optional env vars: AI_HOURLY_LIMIT (default 40), AI_DAILY_LIMIT (default 1500).

import { createHmac } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';

const HOURLY = Number(process.env.AI_HOURLY_LIMIT) || 40;
const DAILY = Number(process.env.AI_DAILY_LIMIT) || 1500;
const MAX_BODY_CHARS = 150_000; // long eligibility criteria fit comfortably

const memory = new Map<string, { count: number; expires: number }>();

function bumpMemory(key: string, ttlMs: number): number {
  const now = Date.now();
  if (memory.size > 5000) for (const [k, v] of Array.from(memory)) if (v.expires < now) memory.delete(k);
  const cur = memory.get(key);
  if (!cur || cur.expires < now) {
    memory.set(key, { count: 1, expires: now + ttlMs });
    return 1;
  }
  cur.count += 1;
  return cur.count;
}

async function bump(key: string, ttlMs: number): Promise<number> {
  const local = bumpMemory(key, ttlMs);
  try {
    const db = getAdminDb();
    const ref = db.collection('ai_rate_limits').doc(key);
    const work = db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const count = (snap.data()?.count ?? 0) + 1;
      tx.set(ref, { count, expiresAt: new Date(Date.now() + ttlMs) });
      return count;
    });
    work.catch(() => {});
    return await Promise.race([
      work,
      new Promise<number>((resolve) => setTimeout(() => resolve(local), 1500)),
    ]);
  } catch {
    return local;
  }
}

function sameSite(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false; // browsers always send Origin on POST
  try {
    return new URL(origin).host === req.headers.get('host');
  } catch {
    return false;
  }
}

/** Returns a response to send back when the request should stop, or null to go ahead. */
export async function guardAiRequest(req: NextRequest): Promise<NextResponse | null> {
  if (!sameSite(req)) {
    return NextResponse.json({ error: 'Requests must come from the TrialMatchRX site' }, { status: 403 });
  }

  const body = await req.clone().text();
  if (body.length > MAX_BODY_CHARS) {
    return NextResponse.json({ error: 'Request is too large' }, { status: 413 });
  }

  const ip = (req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown').trim();
  const salt = process.env.CRON_SECRET || 'trialmatchrx';
  const who = createHmac('sha256', salt).update(ip).digest('hex').slice(0, 24);
  const iso = new Date().toISOString();

  const mine = await bump(`h_${iso.slice(0, 13)}_${who}`, 60 * 60 * 1000);
  if (mine > HOURLY) {
    return NextResponse.json(
      { error: 'You have reached the hourly limit for AI features. Please try again in a little while.' },
      { status: 429, headers: { 'Retry-After': '1800' } }
    );
  }
  const all = await bump(`d_${iso.slice(0, 10)}`, 24 * 60 * 60 * 1000);
  if (all > DAILY) {
    return NextResponse.json(
      { error: 'AI features are resting for today. Trial search still works.' },
      { status: 429, headers: { 'Retry-After': '3600' } }
    );
  }
  return null;
}
