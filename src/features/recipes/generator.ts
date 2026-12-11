import type { Allergen, Diet, Recipe } from '../../types';
import { RECIPES, VARIATIONS, type Variation } from './recipeData';

export interface GenOptions {
  pantry: string[];
  diet: Diet;
  allergens: Allergen[];
  dislikes: string[];
  meal: 'any' | 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'prep';
  highProtein: boolean;
  quick: boolean;
  seed: number;
  count?: number;
}

export interface Idea {
  recipe: Recipe; // already has the variation applied
  matched: string[];
  missing: string[];
}

// Deterministic PRNG so "Shuffle" gives new-but-repeatable results.
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Whole-word, plural-tolerant matching: "peas" matches "pea" but not "peanut butter".
const word = (w: string) => w.replace(/(ies)$/, 'y').replace(/(oes|ses|shes|ches)$/, (m) => m.slice(0, -2)).replace(/s$/, '');
const norm = (s: string) => s.toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/[\s-]+/).filter(Boolean).map(word).join(' ');
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function matches(a: string, b: string) {
  const x = norm(a);
  const y = norm(b);
  if (x.length < 3 || y.length < 3) return false;
  const has = (hay: string, needle: string) => new RegExp(`(^| )${esc(needle)}( |$)`).test(hay);
  return has(x, y) || has(y, x);
}

export function dietAllows(recipeDiets: Diet[], diet: Diet) {
  if (diet === 'none') return true;
  return recipeDiets.includes(diet);
}

function safeFor(allergens: Allergen[], dislikes: string[], diet: Diet, items: string[], tags: Allergen[], notFor: Diet[] = []) {
  if (tags.some((a) => allergens.includes(a))) return false;
  if (notFor.includes(diet)) return false;
  return !dislikes.some((d) => items.some((i) => matches(i, d)));
}

export function applyVariation(base: Recipe, v: Variation): Recipe {
  if (v.id === 'classic') return base;
  const m = base.perServing;
  return {
    ...base,
    id: `${base.id}~${v.id}`,
    name: `${base.name} — ${v.label.toLowerCase()}`,
    variation: v.label,
    ingredients: [...base.ingredients, ...v.add.map(([item, qty]) => ({ item, qty }))],
    steps: [...base.steps, v.step],
    allergens: [...new Set([...base.allergens, ...v.allergens])],
    diets: base.diets.filter((d) => !v.notFor.includes(d)),
    perServing: {
      calories: m.calories + (v.delta.calories ?? 0),
      protein: m.protein + (v.delta.protein ?? 0),
      carbs: m.carbs + (v.delta.carbs ?? 0),
      fat: m.fat + (v.delta.fat ?? 0),
    },
  };
}

/** Score + filter the curated set, then add a safe rule-based twist to each pick. */
export function generateIdeas(o: GenOptions): Idea[] {
  const rand = mulberry32(o.seed);
  const pantry = o.pantry.filter(Boolean);

  const candidates = RECIPES.filter((r) =>
    dietAllows(r.diets, o.diet) &&
    safeFor(o.allergens, o.dislikes, o.diet, r.ingredients.map((i) => i.item), r.allergens) &&
    (o.meal === 'any' || r.tags.includes(o.meal)) &&
    (!o.quick || r.timeMin <= 20),
  ).map((r) => {
    const matched = r.keyIngredients.filter((k) => pantry.some((p) => matches(p, k)));
    const missing = r.keyIngredients.filter((k) => !matched.includes(k));
    let score = matched.length * 10 + rand() * 6;
    if (o.highProtein) score += r.perServing.protein / 4;
    if (pantry.length && matched.length === 0) score -= 15;
    return { r, matched, missing, score };
  }).sort((a, b) => b.score - a.score);

  return candidates.slice(0, o.count ?? 4).map(({ r, matched, missing }) => {
    const twists = VARIATIONS.filter((v) =>
      v.fits(r) && safeFor(o.allergens, o.dislikes, o.diet, v.add.map(([i]) => i), v.allergens, v.notFor));
    const v = twists[Math.floor(rand() * twists.length)] ?? VARIATIONS[0];
    return { recipe: applyVariation(r, v), matched, missing };
  });
}
