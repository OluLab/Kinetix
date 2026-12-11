import { useState } from 'react';
import { db } from '../../db/db';
import type { MealEntry, MealType } from '../../types';
import { num } from '../../lib/format';
import { compressImage } from '../../lib/device';
import { Button, Field, Segmented, Sheet, TextArea, toast } from '../../components/ui';

export const MEAL_TYPES: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Breakfast' }, { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' }, { value: 'snack', label: 'Snack' },
];

export function guessMealType(): MealType {
  const h = new Date().getHours();
  return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 21 ? 'dinner' : 'snack';
}

/** Save a meal as a quick-add template (keyed by name). */
export async function rememberMeal(e: Pick<MealEntry, 'name' | 'type' | 'calories' | 'protein' | 'carbs' | 'fat'>) {
  const existing = await db.meals.where('name').equals(e.name).first();
  await db.meals.put({
    id: existing?.id, name: e.name, type: e.type,
    calories: e.calories, protein: e.protein, carbs: e.carbs, fat: e.fat,
    uses: (existing?.uses ?? 0) + 1, lastUsed: Date.now(),
  });
}

export function MealForm({ open, date, entry, onClose }: {
  open: boolean;
  date: string;
  entry?: MealEntry | null; // editing when present
  onClose: () => void;
}) {
  return open ? <Form key={entry?.id ?? 'new'} date={date} entry={entry ?? undefined} onClose={onClose} /> : null;
}

function Form({ date, entry, onClose }: { date: string; entry?: MealEntry; onClose: () => void }) {
  const [name, setName] = useState(entry?.name ?? '');
  const [type, setType] = useState<MealType>(entry?.type ?? guessMealType());
  const [cal, setCal] = useState(entry ? String(entry.calories) : '');
  const [p, setP] = useState(entry ? String(entry.protein) : '');
  const [c, setC] = useState(entry ? String(entry.carbs) : '');
  const [f, setF] = useState(entry ? String(entry.fat) : '');
  const [notes, setNotes] = useState(entry?.notes ?? '');
  const [photo, setPhoto] = useState<string | undefined>(entry?.photo);
  const [fav, setFav] = useState(!entry);
  const [tried, setTried] = useState(false);

  const calN = num(cal, { max: 10_000, int: true });
  const macro = (v: string) => (v.trim() === '' ? 0 : num(v, { max: 1000 }));
  const pN = macro(p), cN = macro(c), fN = macro(f);
  const fromMacros = Math.round((pN ?? 0) * 4 + (cN ?? 0) * 4 + (fN ?? 0) * 9);

  const errors = {
    name: !name.trim() ? 'What did you eat?' : null,
    cal: calN === null ? 'Enter calories (0–10000)' : null,
    p: pN === null ? '0–1000 g' : null,
    c: cN === null ? '0–1000 g' : null,
    f: fN === null ? '0–1000 g' : null,
  };
  const valid = Object.values(errors).every((e) => !e);
  const show = (e: string | null) => (tried ? e : null);

  const save = async () => {
    setTried(true);
    if (!valid) return;
    const data = {
      date, name: name.trim(), type, calories: calN!, protein: pN!, carbs: cN!, fat: fN!,
      notes: notes.trim() || undefined, photo,
    };
    try {
      if (entry?.id) await db.entries.update(entry.id, data);
      else await db.entries.add({ ...data, createdAt: Date.now() });
      if (fav) await rememberMeal(data);
      toast(entry ? 'Meal updated' : 'Meal logged');
      onClose();
    } catch (e) {
      toast(`Couldn’t save: ${(e as Error).message}`, 'error');
    }
  };

  const del = async () => {
    if (!entry?.id || !confirm(`Delete “${entry.name}”?`)) return;
    await db.entries.delete(entry.id);
    toast('Meal deleted');
    onClose();
  };

  const onPhoto = async (file?: File) => {
    if (!file) return;
    try { setPhoto(await compressImage(file)); } catch (e) { toast((e as Error).message, 'error'); }
  };

  return (
    <Sheet open title={entry ? 'Edit meal' : 'Log a meal'} onClose={onClose}>
      <Field label="Meal" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Chicken rice bowl" maxLength={80} error={show(errors.name)} />
      <Segmented value={type} onChange={setType} options={MEAL_TYPES} />
      <Field label="Calories (kcal)" inputMode="numeric" value={cal} onChange={(e) => setCal(e.target.value)} error={show(errors.cal)}
        hint={fromMacros > 0 && cal.trim() !== '' && calN !== fromMacros ? `From macros ≈ ${fromMacros} kcal` : undefined} />
      {fromMacros > 0 && cal.trim() === '' && (
        <Button variant="secondary" className="w-full" onClick={() => setCal(String(fromMacros))}>Use {fromMacros} kcal from macros</Button>
      )}
      <div className="grid grid-cols-3 gap-2">
        <Field label="Protein g" inputMode="decimal" value={p} onChange={(e) => setP(e.target.value)} error={show(errors.p)} />
        <Field label="Carbs g" inputMode="decimal" value={c} onChange={(e) => setC(e.target.value)} error={show(errors.c)} />
        <Field label="Fat g" inputMode="decimal" value={f} onChange={(e) => setF(e.target.value)} error={show(errors.f)} />
      </div>
      <TextArea label="Notes (optional)" value={notes} onChange={setNotes} />

      <div>
        <span className="mb-1 block text-sm font-medium text-zinc-600 dark:text-zinc-400">Photo (optional)</span>
        {photo ? (
          <div className="relative">
            <img src={photo} alt="Meal" className="max-h-56 w-full rounded-xl object-cover" />
            <Button variant="secondary" className="absolute top-2 right-2" onClick={() => setPhoto(undefined)}>Remove</Button>
          </div>
        ) : (
          <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 font-semibold text-brand dark:border-zinc-700">
            📷 Add photo
            <input type="file" accept="image/*" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
          </label>
        )}
      </div>

      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" checked={fav} onChange={(e) => setFav(e.target.checked)} className="h-5 w-5 accent-orange-500" />
        <span>Save to quick-add</span>
      </label>

      <Button size="lg" className="w-full" onClick={save}>{entry ? 'Save changes' : 'Log meal'}</Button>
      {entry && <Button variant="danger" className="w-full" onClick={del}>Delete</Button>}
    </Sheet>
  );
}
