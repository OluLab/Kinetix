import { useMemo, useState } from 'react';
import { db } from '../../db/db';
import type { Allergen, Recipe } from '../../types';
import { useProfile, updateProfile } from '../../lib/profile';
import { today } from '../../lib/format';
import { suggestConsumeBy } from '../prep/prepRules';
import { Button, Card, Chip, Field, Notice, Sheet, Stepper, toast } from '../../components/ui';
import { ALLERGENS } from './recipeData';
import { generateIdeas, type GenOptions, type Idea } from './generator';

const MEALS: { value: GenOptions['meal']; label: string }[] = [
  { value: 'any', label: 'Any' }, { value: 'breakfast', label: 'Breakfast' }, { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' }, { value: 'snack', label: 'Snack' }, { value: 'prep', label: 'Batch-friendly' },
];

const splitList = (s: string) => s.split(/[,\n]/).map((x) => x.trim().toLowerCase()).filter(Boolean);

export function RecipeIdeas() {
  const profile = useProfile();
  const [pantryText, setPantryText] = useState<string | null>(null);
  const [meal, setMeal] = useState<GenOptions['meal']>('any');
  const [highProtein, setHighProtein] = useState(false);
  const [quick, setQuick] = useState(false);
  const [seed, setSeed] = useState(() => Date.now() % 100_000);
  const [open, setOpen] = useState<Recipe | null>(null);

  const pantryValue = pantryText ?? profile.pantry.join(', ');
  const pantry = useMemo(() => splitList(pantryValue), [pantryValue]);

  const ideas: Idea[] = useMemo(() => generateIdeas({
    pantry, diet: profile.diet, allergens: profile.allergens, dislikes: profile.dislikes,
    meal, highProtein, quick, seed, count: 5,
  }), [pantry, profile.diet, profile.allergens, profile.dislikes, meal, highProtein, quick, seed]);

  const toggleAllergen = (a: Allergen) => updateProfile({
    allergens: profile.allergens.includes(a) ? profile.allergens.filter((x) => x !== a) : [...profile.allergens, a],
  });

  return (
    <div className="space-y-4">
      <Notice tone="warn">
        <b>Allergy & safety:</b> recipes containing the allergens you flag below are hidden, but tags are best-effort and
        brands differ — always read the labels. Calories/macros are rough estimates, not nutrition or medical advice.
      </Notice>

      <Card className="space-y-3">
        <Field
          label="Ingredients you have"
          hint="Comma separated, e.g. chicken, rice, broccoli, garlic"
          value={pantryValue}
          onChange={(e) => setPantryText(e.target.value)}
          onBlur={() => updateProfile({ pantry: pantry })}
          autoCapitalize="none"
        />
        <div>
          <div className="mb-2 text-sm font-medium text-zinc-600 dark:text-zinc-400">Meal</div>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {MEALS.map((m) => <Chip key={m.value} active={meal === m.value} onClick={() => setMeal(m.value)}>{m.label}</Chip>)}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip active={highProtein} onClick={() => setHighProtein(!highProtein)}>💪 High protein</Chip>
          <Chip active={quick} onClick={() => setQuick(!quick)}>⚡ ≤ 20 min</Chip>
        </div>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">
            Allergens to avoid {profile.allergens.length ? `(${profile.allergens.length} flagged)` : ''} · Diet: {profile.diet}
          </summary>
          <div className="flex flex-wrap gap-2 pt-1">
            {ALLERGENS.map((a) => <Chip key={a.id} active={profile.allergens.includes(a.id)} onClick={() => toggleAllergen(a.id)}>{a.label}</Chip>)}
          </div>
          <p className="mt-2 text-xs text-zinc-500">Diet type and disliked foods live in Home → Settings.</p>
        </details>
        <Button className="w-full" onClick={() => { void updateProfile({ pantry }); setSeed((s) => s + 7919); }}>🎲 Shuffle ideas</Button>
      </Card>

      {ideas.length === 0 && (
        <Notice>No recipes fit those filters. Try removing a filter or a disliked food.</Notice>
      )}

      {ideas.map(({ recipe, matched, missing }) => (
        <Card key={recipe.id} onClick={() => setOpen(recipe)}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-semibold leading-snug">{recipe.name}</div>
              <div className="mt-0.5 text-sm text-zinc-500">{recipe.summary}</div>
            </div>
            <div className="shrink-0 text-right text-sm tabular-nums">
              <div className="font-bold">{recipe.perServing.calories} kcal</div>
              <div className="text-zinc-500">{recipe.perServing.protein}g protein</div>
              <div className="text-zinc-500">{recipe.timeMin} min</div>
            </div>
          </div>
          {pantry.length > 0 && (
            <div className="mt-2 text-sm">
              {matched.length > 0 && <span className="text-green-700 dark:text-green-400">✓ {matched.join(', ')}</span>}
              {missing.length > 0 && <span className="text-zinc-500">{matched.length ? ' · ' : ''}need: {missing.join(', ')}</span>}
            </div>
          )}
          {recipe.allergens.length > 0 && <div className="mt-1 text-xs text-amber-700 dark:text-amber-400">Contains: {recipe.allergens.join(', ')}</div>}
        </Card>
      ))}

      <RecipeSheet recipe={open} onClose={() => setOpen(null)} />
    </div>
  );
}

export function RecipeSheet({ recipe, onClose }: { recipe: Recipe | null; onClose: () => void }) {
  const [portions, setPortions] = useState<number | null>(null);
  if (!recipe) return <Sheet open={false} title="" onClose={onClose}>{null}</Sheet>;
  const n = portions ?? recipe.servings;
  const m = recipe.perServing;

  const addToPrep = async () => {
    await db.prep.add({
      name: recipe.name, recipeId: recipe.id, portions: n, eaten: 0, discarded: 0, prepped: false,
      prepDate: today(), consumeBy: suggestConsumeBy(today(), recipe.name + ' ' + recipe.ingredients.map((i) => i.item).join(' ')), perPortion: { ...m }, createdAt: Date.now(),
      notes: recipe.allergens.length ? `Contains: ${recipe.allergens.join(', ')}` : undefined,
    });
    toast(`Added to Prep: ${n} portions`);
    setPortions(null);
    onClose();
  };

  const logNow = async () => {
    const h = new Date().getHours();
    await db.entries.add({
      date: today(), name: recipe.name, type: h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 21 ? 'dinner' : 'snack',
      ...m, createdAt: Date.now(),
    });
    toast('Logged to today’s meals');
    onClose();
  };

  return (
    <Sheet open title={recipe.name} onClose={() => { setPortions(null); onClose(); }}>
      <p className="text-zinc-600 dark:text-zinc-400">{recipe.summary}</p>
      <div className="grid grid-cols-4 gap-2 rounded-2xl bg-white p-3 text-center ring-1 ring-black/5 dark:bg-zinc-900 dark:ring-white/10">
        {([['kcal', m.calories], ['protein', `${m.protein}g`], ['carbs', `${m.carbs}g`], ['fat', `${m.fat}g`]] as const).map(([l, v]) => (
          <div key={l}><div className="font-bold tabular-nums">{v}</div><div className="text-xs text-zinc-500">{l}</div></div>
        ))}
      </div>
      <p className="text-center text-xs text-zinc-500">Per serving (approx.) · makes {recipe.servings} · {recipe.timeMin} min</p>

      {recipe.allergens.length > 0 && <Notice tone="danger">Contains: {recipe.allergens.join(', ')}. Check every label.</Notice>}

      <div>
        <h3 className="mb-2 font-bold">Ingredients</h3>
        <ul className="space-y-1.5">
          {recipe.ingredients.map((i, k) => (
            <li key={k} className="flex justify-between gap-3 border-b border-zinc-200 pb-1.5 dark:border-zinc-800">
              <span>{i.item}</span><span className="shrink-0 text-zinc-500">{i.qty}</span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="mb-2 font-bold">Method</h3>
        <ol className="list-decimal space-y-2 pl-5">
          {recipe.steps.map((s, k) => <li key={k}>{s}</li>)}
        </ol>
      </div>

      <Card className="space-y-3">
        <Stepper label="Portions to prep" value={n} min={1} max={20} onChange={setPortions} />
        <Button size="lg" className="w-full" onClick={addToPrep}>🥡 Add to meal prep</Button>
        <Button variant="secondary" className="w-full" onClick={logNow}>Log 1 serving as eaten today</Button>
      </Card>
      <p className="text-xs text-zinc-500">Cook meat, fish and eggs thoroughly. Cool leftovers within 2 hours and refrigerate. Idea generated from a built-in recipe list — not dietary or medical advice.</p>
    </Sheet>
  );
}
