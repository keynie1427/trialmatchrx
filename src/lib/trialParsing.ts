// src/lib/trialParsing.ts
//
// One shared place for reading phases, biomarkers and stages out of
// ClinicalTrials.gov records. Everything here matches whole words: a plain
// "includes('MET')" also hits "metastatic", and "includes('RET')" hits
// "retreatment", which tagged nearly every trial with markers it never mentions.

import type { TrialPhase, CancerStage } from '@/types';

/** ClinicalTrials.gov v2 sends combined phases as a list, e.g. ["PHASE1","PHASE2"]. */
export function mapPhases(phases?: string[] | string | null): TrialPhase {
  const list = (Array.isArray(phases) ? phases : phases ? [phases] : []).filter(Boolean);
  const has = (p: string) => list.includes(p);
  if (has('PHASE1') && has('PHASE2')) return 'Phase 1/Phase 2';
  if (has('PHASE2') && has('PHASE3')) return 'Phase 2/Phase 3';
  if (has('PHASE1')) return 'Phase 1';
  if (has('PHASE2')) return 'Phase 2';
  if (has('PHASE3')) return 'Phase 3';
  if (has('PHASE4')) return 'Phase 4';
  if (has('EARLY_PHASE1')) return 'Early Phase 1';
  return 'Not Applicable';
}

// ALK, MET and RET are case-sensitive on purpose ("met" and "ret" are ordinary text).
const BIOMARKER_PATTERNS: [string, RegExp][] = [
  ['EGFR', /\bEGFR/],
  ['ALK', /\bALK\b/],
  ['ROS1', /\bROS-?1\b/i],
  ['KRAS', /\bK-?RAS/i],
  ['BRAF', /\bB-?RAF/i],
  ['HER2', /\bHER-?2/i],
  ['PD-L1', /\bPD-?L1\b/i],
  ['BRCA', /\bBRCA/i],
  ['MSI-H', /\bMSI-?H\b|\bmicrosatellite instability[- ]high\b/i],
  ['NTRK', /\bNTRK/i],
  ['RET', /\bRET\b/],
  ['MET', /\bMET\b|\bc-?Met\b/],
  ['PIK3CA', /\bPIK3CA\b/i],
  ['FGFR', /\bFGFR/i],
  ['IDH1', /\bIDH-?1\b/i],
  ['IDH2', /\bIDH-?2\b/i],
];

export function extractBiomarkers(text: string): string[] {
  const t = text || '';
  return BIOMARKER_PATTERNS.filter(([, re]) => re.test(t)).map(([name]) => name);
}

const STAGE_PATTERNS: [CancerStage, RegExp][] = [
  ['Stage I', /\bstages? (i|1)[abc]?\d?\b/i],
  ['Stage II', /\bstages? (ii|2)[abc]?\d?\b/i],
  ['Stage III', /\bstages? (iii|3)[abcd]?\d?\b/i],
  ['Stage IV', /\bstages? (iv|4)[abc]?\d?\b/i],
  ['Metastatic', /\bmetasta(tic|ses|sis)\b/i],
  ['Locally Advanced', /\blocally advanced\b/i],
  ['Recurrent', /\brecurrent\b/i],
];

export function extractStages(text: string, conditions: string[] = []): CancerStage[] {
  const t = `${text || ''} ${conditions.join(' ')}`;
  return STAGE_PATTERNS.filter(([, re]) => re.test(t)).map(([name]) => name);
}

const PHASE_CODES: Record<TrialPhase, string | null> = {
  'Early Phase 1': 'AREA[Phase]EARLY_PHASE1',
  'Phase 1': 'AREA[Phase]PHASE1',
  'Phase 1/Phase 2': '(AREA[Phase]PHASE1 AND AREA[Phase]PHASE2)',
  'Phase 2': 'AREA[Phase]PHASE2',
  'Phase 2/Phase 3': '(AREA[Phase]PHASE2 AND AREA[Phase]PHASE3)',
  'Phase 3': 'AREA[Phase]PHASE3',
  'Phase 4': 'AREA[Phase]PHASE4',
  'Not Applicable': 'AREA[Phase]NA',
};

/** ClinicalTrials.gov advanced-filter clause for the phases a person picked. */
export function buildPhaseFilter(phases?: TrialPhase[]): string | null {
  const parts = (phases ?? []).map((p) => PHASE_CODES[p]).filter(Boolean);
  return parts.length ? `(${parts.join(' OR ')})` : null;
}

/** Registry ages come as "18 Years", "6 Months", "30 Days". Returned in years (6 months = 0.5). */
export function parseAgeYears(age?: string | null): number | undefined {
  const m = (age || '').match(/(\d+(?:\.\d+)?)\s*(year|month|week|day|hour|minute)?/i);
  if (!m) return undefined;
  const perYear: Record<string, number> = { year: 1, month: 12, week: 52, day: 365, hour: 8760, minute: 525600 };
  return parseFloat(m[1]) / perYear[(m[2] || 'year').toLowerCase()];
}

/** "18+", "6 mo+", or "Any" when the trial lists no minimum. */
export function formatMinAge(years?: number): string {
  if (!years) return 'Any';
  if (Number.isInteger(years)) return `${years}+`;
  return years < 1 / 12 ? '<1 mo+' : `${Math.round(years * 12)} mo+`;
}

/**
 * Highest ECOG score a trial accepts, or undefined when the text is missing,
 * unclear, or gives different limits for different groups. Never guesses.
 */
export function extractEcogMax(text?: string | null): number | undefined {
  const inclusion = (text || '').replace(/\\([<>=~*\[\]-])/g, '$1').split(/exclusion criteria/i)[0];
  const limits = new Set<number>();
  const mention = /\b(?:ECOG|Eastern Cooperative Oncology Group)\b([^\n]{0,140})/gi;
  for (const [, after] of Array.from(inclusion.matchAll(mention))) {
    const m = after.match(
      /^([^0-9]{0,90}?)(?<![\d.])([0-4])(?![\d.]\d|\d)((?:\s*(?:-|–|—|,|\/|to|or|and|through)+\s*(?:or|and)?\s*[0-4](?!\d|\s*(?:weeks?|days?|months?|years?)))*)(\s*(?:or|and)\s+(?:less|lower|below|better|under|greater|more|higher|above|worse))?/i
    );
    if (!m) continue;
    const [, before, first, rest, tail = ''] = m;
    if (/[>≥]|greater|more than|at least|higher/i.test(before) || /greater|more|higher|above|worse/i.test(tail)) return undefined;
    const nums = [first, ...(rest.match(/[0-4]/g) || [])].map(Number);
    const strictLess = /(?:<|less than|below)\s*$/i.test(before);
    const upTo = strictLess || /(?:≤|<=|=<|⩽|less than or equal to|no more than|not more than|up to|maximum(?: of)?|at most)\s*$/i.test(before) || Boolean(tail);
    const max = Math.max(...nums);
    // A lone "ECOG 1" does not say whether 0 is also accepted
    if (nums.length === 1 && !upTo && max !== 0) return undefined;
    limits.add(strictLess && !/equal/i.test(before) ? max - 1 : max);
  }
  return limits.size === 1 ? Array.from(limits)[0] : undefined;
}
