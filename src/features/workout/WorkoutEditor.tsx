import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import type { ExerciseMode, WorkoutRoute, WorkoutStep } from '../../types';
import { Button, Card, Field, IconButton, Notice, Page, Segmented, Sheet, Stepper, toast } from '../../components/ui';
import { uid } from './exercises';
import { useExerciseMap } from './useExerciseMap';

const blank = (): WorkoutRoute => ({
  name: '', description: '', steps: [], rounds: 3, restBetweenStepsS: 15, restBetweenRoundsS: 60, updatedAt: Date.now(),
});

export function WorkoutEditor({ id, onDone }: { id?: number; onDone: (id?: number) => void }) {
  const existing = useLiveQuery(() => (id ? db.workouts.get(id) : undefined), [id]);
  const ex = useExerciseMap();
  const [w, setW] = useState<WorkoutRoute | null>(id ? null : blank());
  const [picker, setPicker] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { if (existing && !w) setW(structuredClone(existing)); }, [existing, w]);
  if (!w) return <Page title="Edit" back={() => onDone(id)}><p className="text-zinc-500">Loading…</p></Page>;

  const patch = (p: Partial<WorkoutRoute>) => setW({ ...w, ...p });
  const patchStep = (i: number, p: Partial<WorkoutStep>) => patch({ steps: w.steps.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= w.steps.length) return;
    const steps = [...w.steps];
    [steps[i], steps[j]] = [steps[j], steps[i]];
    patch({ steps });
  };

  const save = async () => {
    if (!w.name.trim()) return setError('Give the circuit a name.');
    if (!w.steps.length) return setError('Add at least one exercise.');
    const rec = { ...w, name: w.name.trim(), updatedAt: Date.now() };
    const newId = (await db.workouts.put(rec)) as number;
    toast('Circuit saved');
    onDone(newId);
  };

  const del = async () => {
    if (!id || !confirm(`Delete “${w.name}”?`)) return;
    await db.workouts.delete(id);
    toast('Circuit deleted');
    onDone();
  };

  const duplicate = async () => {
    const { id: _omit, ...rest } = w;
    void _omit;
    const newId = (await db.workouts.add({ ...rest, name: `${w.name} (copy)`, builtIn: false, updatedAt: Date.now() })) as number;
    toast('Copied');
    onDone(newId);
  };

  return (
    <Page title={id ? 'Edit circuit' : 'New circuit'} back={() => onDone(id)} action={<Button variant="ghost" onClick={save}>Save</Button>}>
      {error && <Notice tone="danger">{error}</Notice>}
      <Field label="Name" value={w.name} onChange={(e) => { patch({ name: e.target.value }); setError(null); }} placeholder="e.g. Morning blast" maxLength={50} />
      <Field label="Description (optional)" value={w.description ?? ''} onChange={(e) => patch({ description: e.target.value })} maxLength={140} />

      <Card className="space-y-3">
        <Stepper label="Rounds" value={w.rounds} min={1} max={10} onChange={(rounds) => patch({ rounds })} />
        <Stepper label="Rest between exercises" value={w.restBetweenStepsS} min={0} max={180} step={5} suffix="s" onChange={(v) => patch({ restBetweenStepsS: v })} />
        <Stepper label="Rest between rounds" value={w.restBetweenRoundsS} min={0} max={300} step={15} suffix="s" onChange={(v) => patch({ restBetweenRoundsS: v })} />
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Exercises</h2>
        <Button variant="ghost" onClick={() => setPicker(true)}>+ Add</Button>
      </div>

      {w.steps.map((s, i) => {
        const e = ex.get(s.exerciseId);
        return (
          <Card key={s.id} className="space-y-3">
            <div className="flex items-center gap-1">
              <span className="w-6 text-zinc-400">{i + 1}.</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{e?.name ?? s.exerciseId}</span>
              <IconButton label="Move up" onClick={() => move(i, -1)}>↑</IconButton>
              <IconButton label="Move down" onClick={() => move(i, 1)}>↓</IconButton>
              <IconButton label="Remove" onClick={() => patch({ steps: w.steps.filter((_, j) => j !== i) })}>✕</IconButton>
            </div>
            <Segmented<ExerciseMode>
              value={s.mode}
              onChange={(mode) => patchStep(i, mode === 'reps' ? { mode, reps: s.reps ?? e?.defaultReps ?? 10 } : { mode, seconds: s.seconds ?? e?.defaultSeconds ?? 30 })}
              options={[{ value: 'reps', label: 'Reps' }, { value: 'time', label: 'Timed' }]}
            />
            {s.mode === 'reps'
              ? <Stepper label="Reps" value={s.reps ?? 10} min={1} max={200} onChange={(reps) => patchStep(i, { reps })} />
              : <Stepper label="Seconds" value={s.seconds ?? 30} min={5} max={600} step={5} suffix="s" onChange={(seconds) => patchStep(i, { seconds })} />}
          </Card>
        );
      })}
      {!w.steps.length && <Button variant="secondary" className="w-full" onClick={() => setPicker(true)}>+ Add your first exercise</Button>}

      <Button size="lg" className="w-full" onClick={save}>Save circuit</Button>
      {id && (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={duplicate}>Duplicate</Button>
          <Button variant="danger" onClick={del}>Delete</Button>
        </div>
      )}

      <ExercisePicker
        open={picker}
        onClose={() => setPicker(false)}
        onPick={(exerciseId) => {
          const e = ex.get(exerciseId);
          const step: WorkoutStep = e?.defaultMode === 'time'
            ? { id: uid(), exerciseId, mode: 'time', seconds: e.defaultSeconds ?? 30 }
            : { id: uid(), exerciseId, mode: 'reps', reps: e?.defaultReps ?? 10 };
          patch({ steps: [...w.steps, step] });
          setPicker(false);
          setError(null);
        }}
      />
    </Page>
  );
}

function ExercisePicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (id: string) => void }) {
  const list = useLiveQuery(() => db.exercises.orderBy('name').toArray(), []);
  const [name, setName] = useState('');
  const [mode, setMode] = useState<ExerciseMode>('reps');
  const [q, setQ] = useState('');

  const addCustom = async () => {
    const clean = name.trim();
    if (!clean) return;
    const id = `custom-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
    await db.exercises.add({ id, name: clean, defaultMode: mode, defaultReps: 10, defaultSeconds: 30, cue: 'Your own exercise — move with control.', custom: true });
    setName('');
    onPick(id);
  };

  const shown = (list ?? []).filter((e) => e.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <Sheet open={open} title="Add exercise" onClose={onClose}>
      <Field label="Search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="push-ups, plank…" />
      <div className="space-y-2">
        {shown.map((e) => (
          <Card key={e.id} onClick={() => onPick(e.id)}>
            <div className="flex justify-between gap-2">
              <span className="font-semibold">{e.name}</span>
              <span className="text-sm text-zinc-500">{e.defaultMode === 'reps' ? `×${e.defaultReps}` : `${e.defaultSeconds}s`}</span>
            </div>
            <div className="text-sm text-zinc-500">{e.cue}</div>
          </Card>
        ))}
      </div>
      <Card className="space-y-3">
        <div className="font-semibold">Create your own</div>
        <Field label="Exercise name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pike push-ups" maxLength={40} />
        <Segmented value={mode} onChange={setMode} options={[{ value: 'reps', label: 'Counted in reps' }, { value: 'time', label: 'Timed' }]} />
        <Button className="w-full" disabled={!name.trim()} onClick={addCustom}>Create & add</Button>
      </Card>
    </Sheet>
  );
}
