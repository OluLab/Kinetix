import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { db } from '../../db/db';
import type { Exercise, WorkoutRoute, WorkoutSession } from '../../types';
import { clock } from '../../lib/format';
import { beep, keepAwake } from '../../lib/device';
import { Button, Card, Stat, cx } from '../../components/ui';
import { buildPhases, stepLabel, type Phase } from './plan';

/**
 * Full-screen guided player. Timing is based on timestamps (not counting
 * interval ticks), so it stays accurate even if iOS throttles the page.
 */
export function WorkoutPlayer({ workout, rounds, factor, exercises, onExit }: {
  workout: WorkoutRoute;
  rounds: number;
  factor: number;
  exercises: Map<string, Exercise>;
  onExit: () => void;
}) {
  const phases = useMemo(() => buildPhases(workout, rounds, factor), [workout, rounds, factor]);
  const [idx, setIdx] = useState(0);
  const [phaseStart, setPhaseStart] = useState(() => Date.now());
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [summary, setSummary] = useState<WorkoutSession | null>(null);
  const startedAt = useRef(Date.now());
  const pausedTotal = useRef(0);
  const stats = useRef({ done: 0, skipped: 0, reps: 0, lastRoundDone: 0 });
  const lastBeep = useRef<number>(-1);

  const phase: Phase | undefined = phases[idx];
  const elapsed = ((pausedAt ?? now) - phaseStart) / 1000;
  const remaining = phase && phase.kind !== 'work' ? phase.seconds - elapsed
    : phase?.kind === 'work' && phase.step.mode === 'time' ? (phase.step.seconds ?? 30) - elapsed : null;

  useEffect(() => {
    void keepAwake(true);
    return () => { void keepAwake(false); };
  }, []);

  useEffect(() => {
    if (summary) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [summary]);

  const finish = async (completed: boolean) => {
    const end = Date.now();
    const s: WorkoutSession = {
      workoutId: workout.id,
      workoutName: workout.name,
      startedAt: startedAt.current,
      endedAt: end,
      durationS: Math.round((end - startedAt.current - pausedTotal.current) / 1000),
      roundsPlanned: rounds,
      roundsCompleted: completed ? rounds : stats.current.lastRoundDone,
      stepsCompleted: stats.current.done,
      stepsSkipped: stats.current.skipped,
      totalReps: stats.current.reps,
    };
    if (s.stepsCompleted > 0) await db.sessions.add(s);
    void keepAwake(false);
    setSummary(s);
  };

  const advance = (skipped = false) => {
    const p = phases[idx];
    if (p?.kind === 'work') {
      if (skipped) stats.current.skipped++;
      else {
        stats.current.done++;
        if (p.step.mode === 'reps') stats.current.reps += p.step.reps ?? 0;
      }
      if (p.index === p.total - 1) stats.current.lastRoundDone = p.round;
    }
    if (idx + 1 >= phases.length) {
      beep(1046, 250, 3);
      void finish(true);
      return;
    }
    const next = phases[idx + 1];
    beep(next.kind === 'work' ? 988 : 660, 160, next.kind === 'work' ? 2 : 1);
    lastBeep.current = -1;
    setIdx(idx + 1);
    setPhaseStart(Date.now());
    setPausedAt(null);
  };

  // auto-advance timed phases + 3-2-1 countdown beeps
  useEffect(() => {
    if (pausedAt || remaining == null || summary) return;
    const secLeft = Math.ceil(remaining);
    if (secLeft <= 3 && secLeft >= 1 && lastBeep.current !== secLeft) {
      lastBeep.current = secLeft;
      beep(523, 90);
    }
    if (remaining <= 0) advance();
  }); // runs every render (every 200ms tick) on purpose

  const togglePause = () => {
    if (pausedAt) {
      const gap = Date.now() - pausedAt;
      pausedTotal.current += gap;
      setPhaseStart((s) => s + gap);
      setPausedAt(null);
    } else setPausedAt(Date.now());
  };

  const quit = () => {
    if (stats.current.done === 0 || confirm('End the workout now? Progress so far will be saved.')) void finish(false);
  };

  // ---------- summary ----------
  if (summary) {
    const clean = summary.roundsCompleted >= summary.roundsPlanned && summary.stepsSkipped === 0;
    return (
      <Shell>
        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <div className="text-6xl">{clean ? '🏆' : '💪'}</div>
          <h2 className="text-3xl font-bold">{clean ? 'Circuit complete!' : 'Nice work'}</h2>
          <p className="text-zinc-400">{workout.name}</p>
          <Card className="grid w-full grid-cols-3 gap-2 !bg-zinc-900 text-white">
            <Stat label="Time" value={clock(summary.durationS)} />
            <Stat label="Reps" value={summary.totalReps} />
            <Stat label="Rounds" value={`${summary.roundsCompleted}/${summary.roundsPlanned}`} />
          </Card>
          {summary.stepsSkipped > 0 && <p className="text-sm text-zinc-400">{summary.stepsSkipped} step(s) skipped</p>}
          {summary.stepsCompleted === 0 && <p className="text-sm text-zinc-400">Nothing completed, so this session wasn’t saved.</p>}
        </div>
        <Button size="lg" className="w-full" onClick={onExit}>Done</Button>
      </Shell>
    );
  }

  if (!phase) return null;
  const nextWork = phases.slice(idx + 1).find((p) => p.kind === 'work');
  const ex = phase.kind === 'work' ? exercises.get(phase.step.exerciseId) : undefined;
  const timed = remaining != null;
  const total = phase.kind === 'work' ? phase.step.seconds ?? 30 : phase.seconds;
  const progress = timed ? Math.min(1, Math.max(0, 1 - remaining! / total)) : 0;

  return (
    <Shell tone={phase.kind}>
      <div className="flex items-center justify-between">
        <button onClick={quit} className="min-h-11 px-1 font-semibold text-white/80">✕ End</button>
        <div className="text-sm font-semibold text-white/80">
          {phase.kind === 'work' ? `Round ${phase.round}/${rounds} · ${phase.index + 1}/${phase.total}` : workout.name}
        </div>
        <div className="w-12" />
      </div>

      {/* overall progress */}
      <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
        <div className="h-full bg-white transition-all" style={{ width: `${(idx / phases.length) * 100}%` }} />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <div className="text-lg font-semibold uppercase tracking-widest text-white/70">
          {phase.kind === 'ready' ? 'Get ready' : phase.kind === 'rest' ? phase.label : ex?.name ?? phase.step.exerciseId}
        </div>

        {phase.kind === 'work' && phase.step.mode === 'reps' ? (
          <>
            <div className="text-[7.5rem] font-black leading-none tabular-nums">×{phase.step.reps}</div>
            <div className="tabular-nums text-white/60">{clock(elapsed)}</div>
          </>
        ) : (
          <div className="relative grid place-items-center">
            <svg width="240" height="240" viewBox="0 0 240 240" className="-rotate-90">
              <circle cx="120" cy="120" r="108" fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="12" />
              <circle cx="120" cy="120" r="108" fill="none" stroke="white" strokeWidth="12" strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 108} strokeDashoffset={2 * Math.PI * 108 * progress} />
            </svg>
            <div className="absolute text-7xl font-black tabular-nums">{Math.max(0, Math.ceil(remaining ?? 0))}</div>
          </div>
        )}

        {ex && <p className="max-w-xs text-white/80">{ex.cue}</p>}
        {pausedAt && <p className="rounded-full bg-white/20 px-3 py-1 text-sm font-bold">PAUSED</p>}
      </div>

      <div className="rounded-2xl bg-black/20 p-3 text-center text-sm">
        <span className="text-white/60">Next: </span>
        <span className="font-semibold">
          {nextWork && nextWork.kind === 'work' ? stepLabel(nextWork.step, exercises.get(nextWork.step.exerciseId)) : 'Finish 🎉'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Button size="lg" variant="secondary" className="!bg-white/15 !text-white" onClick={togglePause}>{pausedAt ? '▶' : '❚❚'}</Button>
        {phase.kind === 'work' && phase.step.mode === 'reps' ? (
          <Button size="lg" className="!bg-white !text-zinc-900" onClick={() => advance()}>Done ✓</Button>
        ) : (
          <Button size="lg" variant="secondary" className="!bg-white/15 !text-white" onClick={() => setPhaseStart((s) => s + 10_000)}>+10s</Button>
        )}
        <Button size="lg" variant="secondary" className="!bg-white/15 !text-white" onClick={() => advance(phase.kind === 'work')}>Skip ⏭</Button>
      </div>
    </Shell>
  );
}

function Shell({ tone = 'done', children }: { tone?: Phase['kind'] | 'done'; children: ReactNode }) {
  return (
    <div
      className={cx(
        'fixed inset-0 z-[55] flex flex-col gap-4 px-5 text-white',
        tone === 'work' && 'bg-gradient-to-b from-orange-500 to-orange-700',
        tone === 'rest' && 'bg-gradient-to-b from-sky-600 to-sky-800',
        tone === 'ready' && 'bg-gradient-to-b from-zinc-700 to-zinc-900',
        tone === 'done' && 'bg-zinc-950',
      )}
      style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.5rem)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
    >
      {children}
    </div>
  );
}
