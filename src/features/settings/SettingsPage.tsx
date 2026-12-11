import { useRef, useState } from 'react';
import type { Diet, FitnessLevel, Theme } from '../../types';
import { useProfile, updateProfile } from '../../lib/profile';
import { num } from '../../lib/format';
import { exportBackup, importBackup, wipeAll } from '../../db/backup';
import { restoreDefaults, seedIfEmpty } from '../../db/seed';
import { Button, Card, Chip, Field, Page, Segmented, Select, toast } from '../../components/ui';
import { ALLERGENS } from '../recipes/recipeData';
import { Disclaimer } from './Disclaimer';

export function SettingsPage({ onBack }: { onBack: () => void }) {
  const profile = useProfile();
  const file = useRef<HTMLInputElement>(null);
  const [goalText, setGoalText] = useState<Record<string, string> | null>(null);
  const g = goalText ?? {
    calories: profile.goals.calories ? String(profile.goals.calories) : '',
    protein: profile.goals.protein ? String(profile.goals.protein) : '',
    carbs: profile.goals.carbs ? String(profile.goals.carbs) : '',
    fat: profile.goals.fat ? String(profile.goals.fat) : '',
  };
  const parsed = {
    calories: g.calories.trim() === '' ? 0 : num(g.calories, { max: 10_000, int: true }),
    protein: g.protein.trim() === '' ? 0 : num(g.protein, { max: 1000, int: true }),
    carbs: g.carbs.trim() === '' ? 0 : num(g.carbs, { max: 2000, int: true }),
    fat: g.fat.trim() === '' ? 0 : num(g.fat, { max: 1000, int: true }),
  };
  const goalsValid = Object.values(parsed).every((v) => v !== null);

  const setGoal = (k: keyof typeof g, v: string) => setGoalText({ ...g, [k]: v });
  const saveGoals = async () => {
    if (!goalsValid) return toast('Goals must be whole positive numbers', 'error');
    await updateProfile({ goals: parsed as { calories: number; protein: number; carbs: number; fat: number } });
    setGoalText(null);
    toast('Goals saved');
  };

  const onImport = async (f?: File) => {
    if (!f) return;
    if (!confirm('Importing replaces ALL current data with the backup. Continue?')) return;
    try {
      const n = await importBackup(f);
      toast(`Backup restored (${n} records)`);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      if (file.current) file.current.value = '';
    }
  };

  return (
    <Page title="Settings" back={onBack}>
      <Card className="space-y-3">
        <Field label="Your name" value={profile.name} onChange={(e) => updateProfile({ name: e.target.value })} maxLength={30} />
        <Select<FitnessLevel> label="Fitness level" value={profile.fitnessLevel} onChange={(fitnessLevel) => updateProfile({ fitnessLevel })}
          options={[{ value: 'beginner', label: 'Beginner' }, { value: 'intermediate', label: 'Intermediate' }, { value: 'advanced', label: 'Advanced' }]} />
        <div>
          <div className="mb-1 text-sm font-medium text-zinc-600 dark:text-zinc-400">Distance units</div>
          <Segmented value={profile.units} onChange={(units) => updateProfile({ units })} options={[{ value: 'km', label: 'Kilometres' }, { value: 'mi', label: 'Miles' }]} />
        </div>
        <div>
          <div className="mb-1 text-sm font-medium text-zinc-600 dark:text-zinc-400">Appearance</div>
          <Segmented<Theme> value={profile.theme} onChange={(theme) => updateProfile({ theme })} options={[{ value: 'system', label: 'Auto' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
        </div>
      </Card>

      <h2 className="pt-2 text-lg font-bold">Daily nutrition targets</h2>
      <Card className="space-y-3">
        <p className="text-sm text-zinc-500">Optional. Leave blank to just track. Not sure? A registered dietitian or the NHS BMR/calorie guidance is a better source than a guess.</p>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Calories" inputMode="numeric" value={g.calories} onChange={(e) => setGoal('calories', e.target.value)} error={parsed.calories === null ? 'Number' : null} />
          <Field label="Protein (g)" inputMode="numeric" value={g.protein} onChange={(e) => setGoal('protein', e.target.value)} error={parsed.protein === null ? 'Number' : null} />
          <Field label="Carbs (g)" inputMode="numeric" value={g.carbs} onChange={(e) => setGoal('carbs', e.target.value)} error={parsed.carbs === null ? 'Number' : null} />
          <Field label="Fat (g)" inputMode="numeric" value={g.fat} onChange={(e) => setGoal('fat', e.target.value)} error={parsed.fat === null ? 'Number' : null} />
        </div>
        <Button className="w-full" disabled={!goalText || !goalsValid} onClick={saveGoals}>Save targets</Button>
      </Card>

      <h2 className="pt-2 text-lg font-bold">Diet & allergies</h2>
      <Card className="space-y-3">
        <Select<Diet> label="Diet" value={profile.diet} onChange={(diet) => updateProfile({ diet })}
          options={[{ value: 'none', label: 'No restriction' }, { value: 'vegetarian', label: 'Vegetarian' }, { value: 'vegan', label: 'Vegan' }, { value: 'pescatarian', label: 'Pescatarian' }]} />
        <div>
          <div className="mb-2 text-sm font-medium text-zinc-600 dark:text-zinc-400">Allergens to avoid in meal ideas</div>
          <div className="flex flex-wrap gap-2">
            {ALLERGENS.map((a) => (
              <Chip key={a.id} active={profile.allergens.includes(a.id)}
                onClick={() => updateProfile({ allergens: profile.allergens.includes(a.id) ? profile.allergens.filter((x) => x !== a.id) : [...profile.allergens, a.id] })}>
                {a.label}
              </Chip>
            ))}
          </div>
        </div>
        <DislikesField value={profile.dislikes} />
        <p className="text-xs text-zinc-500">Filtering is best-effort. Always check labels if you have an allergy.</p>
      </Card>

      <h2 className="pt-2 text-lg font-bold">Your data</h2>
      <Card className="space-y-2">
        <Button className="w-full" onClick={() => exportBackup().then(() => toast('Backup ready')).catch((e) => toast(e.message, 'error'))}>⬇ Export backup (JSON)</Button>
        <Button variant="secondary" className="w-full" onClick={() => file.current?.click()}>⬆ Import backup</Button>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onImport(e.target.files?.[0])} />
        <Button variant="secondary" className="w-full" onClick={async () => { await restoreDefaults(); toast('Default circuits restored'); }}>Restore default circuits</Button>
        <Button variant="ghost" className="w-full !text-red-600" onClick={async () => {
          if (!confirm('Delete ALL routes, workouts, meals and prep from this phone? This can’t be undone.')) return;
          await wipeAll();
          await seedIfEmpty();
          toast('All data erased');
        }}>Erase all data</Button>
      </Card>

      <h2 className="pt-2 text-lg font-bold">About & safety</h2>
      <Card className="space-y-3">
        <Disclaimer />
        <p className="text-xs text-zinc-500">Kinetix v1.0 · Maps © OpenStreetMap contributors · Installed as a web app (PWA) — not an App Store app.</p>
      </Card>
    </Page>
  );
}

function DislikesField({ value }: { value: string[] }) {
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? value.join(', ');
  return (
    <Field label="Foods you don’t like" hint="Comma separated, e.g. mushrooms, olives" value={shown} autoCapitalize="none"
      onChange={(e) => setText(e.target.value)}
      onBlur={async () => {
        await updateProfile({ dislikes: shown.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean) });
        setText(null);
      }} />
  );
}
