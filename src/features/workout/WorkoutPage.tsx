import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import type { WorkoutRoute } from '../../types';
import { useExerciseMap } from './useExerciseMap';
import { useNav } from '../../lib/nav';
import { useProfile } from '../../lib/profile';
import { clock } from '../../lib/format';
import { unlockAudio } from '../../lib/device';
import { Button, Card, Chip, Empty, Notice, Page, Segmented, Stat, Stepper } from '../../components/ui';
import { WorkoutPlayer } from './WorkoutPlayer';
import { WorkoutEditor } from './WorkoutEditor';
import { estimateSeconds, scaleStep, stepLabel, totalReps } from './plan';

type View =
  | { v: 'list' }
  | { v: 'start'; id: number }
  | { v: 'play'; id: number; rounds: number; factor: number }
  | { v: 'edit'; id?: number };

export default function WorkoutPage() {
  const { consumeIntent } = useNav();
  const [view, setView] = useState<View>({ v: 'list' });

  useEffect(() => {
    const i = consumeIntent();
    if (i?.kind === 'play-workout') setView({ v: 'start', id: i.id });
  }, [consumeIntent]);

  const back = () => setView({ v: 'list' });
  if (view.v === 'start') return <StartScreen id={view.id} onBack={back} onPlay={(rounds, factor) => setView({ v: 'play', id: view.id, rounds, factor })} onEdit={() => setView({ v: 'edit', id: view.id })} />;
  if (view.v === 'play') return <PlayLoader {...view} onExit={back} />;
  if (view.v === 'edit') return <WorkoutEditor id={view.id} onDone={(id) => setView(id ? { v: 'start', id } : { v: 'list' })} />;
  return <WorkoutList onOpen={(id) => setView({ v: 'start', id })} onNew={() => setView({ v: 'edit' })} />;
}

// ---------------------------------------------------------------------------

function WorkoutList({ onOpen, onNew }: { onOpen: (id: number) => void; onNew: () => void }) {
  const [tab, setTab] = useState<'circuits' | 'history'>('circuits');
  const workouts = useLiveQuery(() => db.workouts.orderBy('updatedAt').reverse().toArray(), []);
  const sessions = useLiveQuery(() => db.sessions.orderBy('startedAt').reverse().limit(50).toArray(), []);
  const ex = useExerciseMap();

  const weekAgo = Date.now() - 7 * 86_400_000;
  const thisWeek = (sessions ?? []).filter((s) => s.startedAt >= weekAgo);

  return (
    <Page title="Workout" action={<Button variant="ghost" onClick={onNew}>+ New</Button>}>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'circuits', label: 'Circuits' }, { value: 'history', label: 'History' }]} />

      {tab === 'circuits' && (
        <div className="space-y-2">
          {workouts?.map((w) => (
            <Card key={w.id} onClick={() => onOpen(w.id!)}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold">{w.name}</div>
                  <div className="mt-0.5 line-clamp-2 text-sm text-zinc-500">
                    {w.steps.map((s) => stepLabel(s, ex.get(s.exerciseId))).join(' · ')}
                  </div>
                </div>
                <div className="shrink-0 text-right text-sm text-zinc-500">
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">{w.rounds} rounds</div>
                  ~{Math.round(estimateSeconds(w) / 60)} min
                </div>
              </div>
            </Card>
          ))}
          {workouts?.length === 0 && <Empty icon="💪" title="No circuits" body="Create one, or restore the defaults in Settings." action={<Button onClick={onNew}>Create circuit</Button>} />}
        </div>
      )}

      {tab === 'history' && (
        <>
          <Card className="grid grid-cols-3 gap-2">
            <Stat label="This week" value={thisWeek.length} />
            <Stat label="Reps (7d)" value={thisWeek.reduce((s, x) => s + x.totalReps, 0)} />
            <Stat label="Time (7d)" value={clock(thisWeek.reduce((s, x) => s + x.durationS, 0))} />
          </Card>
          {sessions?.length === 0 && <Empty icon="⏱" title="No workouts logged yet" body="Finish a circuit and it shows up here." />}
          <div className="space-y-2">
            {sessions?.map((s) => (
              <Card key={s.id}>
                <div className="flex justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{s.workoutName}</div>
                    <div className="text-sm text-zinc-500">{new Date(s.startedAt).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                  <div className="text-right text-sm tabular-nums">
                    <div className="font-semibold">{clock(s.durationS)}</div>
                    <div className="text-zinc-500">{s.roundsCompleted}/{s.roundsPlanned} rds · {s.totalReps} reps</div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </Page>
  );
}

// ---------------------------------------------------------------------------

const INTENSITY = [
  { factor: 0.5, label: 'Easy 50%' },
  { factor: 0.75, label: '75%' },
  { factor: 1, label: 'Full' },
];

function StartScreen({ id, onBack, onPlay, onEdit }: {
  id: number; onBack: () => void; onPlay: (rounds: number, factor: number) => void; onEdit: () => void;
}) {
  const w = useLiveQuery(() => db.workouts.get(id), [id]);
  const { fitnessLevel } = useProfile();
  const ex = useExerciseMap();
  const lastSession = useLiveQuery(() => db.sessions.where('workoutId').equals(id).reverse().sortBy('startedAt').then((s) => s[0]), [id]);
  const [rounds, setRounds] = useState<number | null>(null);
  const [factor, setFactor] = useState(1);

  if (!w) return <Page title="Workout" back={onBack}><p className="text-zinc-500">Loading…</p></Page>;
  const r = rounds ?? w.rounds;
  const preview: WorkoutRoute = { ...w, rounds: r, steps: w.steps.map((s) => scaleStep(s, factor)) };

  return (
    <Page title={w.name} back={onBack} action={<Button variant="ghost" onClick={onEdit}>Edit</Button>}>
      {w.description && <p className="text-zinc-600 dark:text-zinc-400">{w.description}</p>}

      <Card className="grid grid-cols-3 gap-2">
        <Stat label="Est. time" value={`${Math.round(estimateSeconds(w, r, factor) / 60)}m`} />
        <Stat label="Total reps" value={totalReps(preview)} />
        <Stat label="Rounds" value={r} />
      </Card>

      <Card className="space-y-1">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Each round</div>
        {preview.steps.map((s, i) => {
          const e = ex.get(s.exerciseId);
          return (
            <div key={s.id} className="flex items-baseline justify-between gap-3 py-1.5">
              <span className="min-w-0"><span className="mr-2 text-zinc-400">{i + 1}.</span>{e?.name ?? s.exerciseId}</span>
              <span className="shrink-0 font-semibold tabular-nums">{s.mode === 'reps' ? `×${s.reps}` : `${s.seconds}s`}</span>
            </div>
          );
        })}
        <div className="border-t border-zinc-200 pt-2 text-sm text-zinc-500 dark:border-zinc-800">
          Rest: {w.restBetweenStepsS ? `${w.restBetweenStepsS}s between exercises, ` : 'none between exercises, '}{w.restBetweenRoundsS}s between rounds
        </div>
      </Card>

      <Card className="space-y-3">
        <Stepper label="Rounds today" value={r} min={1} max={10} onChange={setRounds} />
        <div>
          <div className="mb-2 text-sm font-medium text-zinc-600 dark:text-zinc-400">Intensity (scales reps & times)</div>
          <div className="flex gap-2">
            {INTENSITY.map((i) => <Chip key={i.factor} active={factor === i.factor} onClick={() => setFactor(i.factor)}>{i.label}</Chip>)}
          </div>
        </div>
      </Card>

      {fitnessLevel === 'beginner' && w.rounds >= 3 && r >= 3 && (
        <Notice>Beginner tip: start with 1 round this week and add a round each week. Quality reps beat rushed ones.</Notice>
      )}
      {lastSession && (
        <p className="text-center text-sm text-zinc-500">
          Last time: {new Date(lastSession.startedAt).toLocaleDateString()} — {lastSession.roundsCompleted}/{lastSession.roundsPlanned} rounds in {clock(lastSession.durationS)}
        </p>
      )}

      <Button size="lg" className="w-full" disabled={!w.steps.length} onClick={() => { unlockAudio(); onPlay(r, factor); }}>▶ Start workout</Button>
      <p className="text-center text-xs text-zinc-500">Turn your ringer on to hear the beeps. Stop if you feel pain or dizziness.</p>
    </Page>
  );
}

function PlayLoader({ id, rounds, factor, onExit }: { id: number; rounds: number; factor: number; onExit: () => void }) {
  const w = useLiveQuery(() => db.workouts.get(id), [id]);
  const ex = useExerciseMap();
  if (!w || !ex.size) return null;
  return <WorkoutPlayer workout={w} rounds={rounds} factor={factor} exercises={ex} onExit={onExit} />;
}
