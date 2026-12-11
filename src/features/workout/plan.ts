import type { Exercise, WorkoutRoute, WorkoutStep } from '../../types';

export type Phase =
  | { kind: 'ready'; seconds: number }
  | { kind: 'work'; step: WorkoutStep; round: number; index: number; total: number }
  | { kind: 'rest'; seconds: number; label: string };

/** Scale reps/seconds (e.g. 0.5 for a lighter version), never below 1. */
export function scaleStep(s: WorkoutStep, factor: number): WorkoutStep {
  if (factor === 1) return s;
  return s.mode === 'reps'
    ? { ...s, reps: Math.max(1, Math.round((s.reps ?? 10) * factor)) }
    : { ...s, seconds: Math.max(5, Math.round(((s.seconds ?? 30) * factor) / 5) * 5) };
}

/** Flatten a circuit into the exact sequence the player walks through. */
export function buildPhases(w: WorkoutRoute, rounds: number, factor: number): Phase[] {
  const phases: Phase[] = [{ kind: 'ready', seconds: 5 }];
  const steps = w.steps.map((s) => scaleStep(s, factor));
  for (let r = 1; r <= rounds; r++) {
    steps.forEach((step, i) => {
      phases.push({ kind: 'work', step, round: r, index: i, total: steps.length });
      const lastInRound = i === steps.length - 1;
      if (!lastInRound && w.restBetweenStepsS > 0) phases.push({ kind: 'rest', seconds: w.restBetweenStepsS, label: 'Rest' });
    });
    if (r < rounds && w.restBetweenRoundsS > 0) phases.push({ kind: 'rest', seconds: w.restBetweenRoundsS, label: `Round ${r} done — rest` });
  }
  return phases;
}

const SEC_PER_REP = 3;

export function estimateSeconds(w: WorkoutRoute, rounds = w.rounds, factor = 1) {
  return buildPhases(w, rounds, factor).reduce((sum, p) => {
    if (p.kind === 'work') return sum + (p.step.mode === 'time' ? p.step.seconds ?? 30 : (p.step.reps ?? 10) * SEC_PER_REP);
    return sum + p.seconds;
  }, 0);
}

export function stepLabel(s: WorkoutStep, ex?: Exercise) {
  const name = ex?.name ?? s.exerciseId;
  return s.mode === 'reps' ? `${s.reps} ${name.toLowerCase()}` : `${s.seconds}s ${name.toLowerCase()}`;
}

export const totalReps = (w: WorkoutRoute) => w.rounds * w.steps.reduce((s, x) => s + (x.mode === 'reps' ? x.reps ?? 0 : 0), 0);
