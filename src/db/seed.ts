import { db } from './db';
import type { Profile } from '../types';
import { DEFAULT_EXERCISES, defaultWorkouts } from '../features/workout/exercises';

export const DEFAULT_PROFILE: Profile = {
  id: 'me',
  name: '',
  fitnessLevel: 'beginner',
  goals: { calories: 0, protein: 0, carbs: 0, fat: 0 },
  diet: 'none',
  allergens: [],
  dislikes: [],
  pantry: [],
  theme: 'system',
  units: 'km',
  disclaimerAccepted: false,
};

/** First launch: put default exercises, circuits and a blank profile in place. */
export async function seedIfEmpty() {
  await db.transaction('rw', db.exercises, db.workouts, db.profile, async () => {
    if ((await db.exercises.count()) === 0) await db.exercises.bulkAdd(DEFAULT_EXERCISES);
    if ((await db.workouts.count()) === 0) await db.workouts.bulkAdd(defaultWorkouts());
    if (!(await db.profile.get('me'))) await db.profile.add(DEFAULT_PROFILE);
  });
}

/** Re-add the built-in circuits and exercises without touching user-made ones. */
export async function restoreDefaults() {
  await db.transaction('rw', db.exercises, db.workouts, async () => {
    await db.exercises.bulkPut(DEFAULT_EXERCISES);
    const builtIns = await db.workouts.filter((w) => !!w.builtIn).primaryKeys();
    await db.workouts.bulkDelete(builtIns);
    await db.workouts.bulkAdd(defaultWorkouts());
  });
}
