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
