import { useState } from 'react';
import { db } from '../../db/db';
import type { PrepBatch } from '../../types';
import { daysBetween, isDateKey, num, today } from '../../lib/format';
import { Button, Field, Notice, Sheet, Stepper, TextArea, toast } from '../../components/ui';
import { suggestConsumeBy } from './prepRules';

export function PrepForm({ open, batch, onClose }: { open: boolean; batch?: PrepBatch | null; onClose: () => void }) {
  return open ? <Form key={batch?.id ?? 'new'} batch={batch ?? undefined} onClose={onClose} /> : null;
}

function Form({ batch, onClose }: { batch?: PrepBatch; onClose: () => void }) {
  const [name, setName] = useState(batch?.name ?? '');
  const [portions, setPortions] = useState(batch?.portions ?? 4);
  const [prepDate, setPrepDate] = useState(batch?.prepDate ?? today());
  const [consumeBy, setConsumeBy] = useState(batch?.consumeBy ?? suggestConsumeBy(today(), ''));
  const [touchedBy, setTouchedBy] = useState(!!batch);
  const [containers, setContainers] = useState(batch?.containers ?? '');
  const [notes, setNotes] = useState(batch?.notes ?? '');
  const [kcal, setKcal] = useState(batch?.perPortion ? String(batch.perPortion.calories) : '');
  const [p, setP] = useState(batch?.perPortion ? String(batch.perPortion.protein) : '');
  const [c, setC] = useState(batch?.perPortion ? String(batch.perPortion.carbs) : '');
  const [f, setF] = useState(batch?.perPortion ? String(batch.perPortion.fat) : '');
  const [tried, setTried] = useState(false);

  const used = (batch?.eaten ?? 0) + (batch?.discarded ?? 0);
  const opt = (v: string, max: number) => (v.trim() === '' ? 0 : num(v, { max }));
  const kN = opt(kcal, 10_000), pN = opt(p, 1000), cN = opt(c, 1000), fN = opt(f, 1000);

  const errors = {
    name: !name.trim() ? 'Name the batch' : null,
    prep: !isDateKey(prepDate) ? 'Pick a date' : null,
    by: !isDateKey(consumeBy) ? 'Pick a date' : isDateKey(prepDate) && daysBetween(prepDate, consumeBy) < 0 ? 'Must be on or after the prep date' : null,
    macros: [kN, pN, cN, fN].some((x) => x === null) ? 'Macros must be positive numbers' : null,
  };
  const show = (e: string | null) => (tried ? e : null);

  // keep the suggested consume-by in sync until the user sets it themselves
  const syncBy = (nextName: string, nextPrep: string) => {
    if (!touchedBy && isDateKey(nextPrep)) setConsumeBy(suggestConsumeBy(nextPrep, nextName));
  };

  const save = async () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const perPortion = kN || pN || cN || fN ? { calories: kN!, protein: pN!, carbs: cN!, fat: fN! } : undefined;
    const data = {
      name: name.trim(), portions, prepDate, consumeBy,
      containers: containers.trim() || undefined, notes: notes.trim() || undefined, perPortion,
    };
    if (batch?.id) await db.prep.update(batch.id, data);
    else await db.prep.add({ ...data, eaten: 0, discarded: 0, prepped: false, createdAt: Date.now() });
    toast(batch ? 'Batch updated' : 'Batch planned');
    onClose();
  };

  return (
    <Sheet open title={batch ? 'Edit batch' : 'Plan a prep batch'} onClose={onClose}>
      <Field label="What are you prepping?" value={name} maxLength={80} placeholder="e.g. Garlic chicken rice bowls"
        onChange={(e) => { setName(e.target.value); syncBy(e.target.value, prepDate); }} error={show(errors.name)} />
      <Stepper label="Portions" value={portions} min={Math.max(1, used)} max={30} onChange={setPortions} />
      <div className="grid grid-cols-2 gap-2">
        <Field label="Prep date" type="date" value={prepDate} onChange={(e) => { setPrepDate(e.target.value); syncBy(name, e.target.value); }} error={show(errors.prep)} />
        <Field label="Consume by" type="date" value={consumeBy} onChange={(e) => { setConsumeBy(e.target.value); setTouchedBy(true); }} error={show(errors.by)} />
      </div>
      <Notice>Fridge guide (UK): eat most cooked leftovers within 2 days and cooked rice within 1 day. Freeze anything you won’t eat in time.</Notice>
      <Field label="Containers (optional)" value={containers} onChange={(e) => setContainers(e.target.value)} placeholder="e.g. 4 × 750 ml glass, blue lids" maxLength={80} />

      <div>
        <div className="mb-1 text-sm font-medium text-zinc-600 dark:text-zinc-400">Per portion (optional — lets “Eat one” log it to Meals)</div>
        <div className="grid grid-cols-4 gap-2">
          <Field label="kcal" inputMode="numeric" value={kcal} onChange={(e) => setKcal(e.target.value)} />
          <Field label="P g" inputMode="decimal" value={p} onChange={(e) => setP(e.target.value)} />
          <Field label="C g" inputMode="decimal" value={c} onChange={(e) => setC(e.target.value)} />
          <Field label="F g" inputMode="decimal" value={f} onChange={(e) => setF(e.target.value)} />
        </div>
        {show(errors.macros) && <p className="mt-1 text-sm text-red-600">{errors.macros}</p>}
      </div>
      <TextArea label="Notes (optional)" value={notes} onChange={setNotes} />
      <Button size="lg" className="w-full" onClick={save}>{batch ? 'Save changes' : 'Add batch'}</Button>
    </Sheet>
  );
}
