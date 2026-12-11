import Dexie, { type EntityTable } from 'dexie';
import type {
  Exercise, Meal, MealEntry, PrepBatch, Profile, Route, WorkoutRoute, WorkoutSession,
} from '../types';

/** All app data lives in IndexedDB on the phone. Nothing leaves the device. */
export const db = new Dexie('kinetix') as Dexie & {
  routes: EntityTable<Route, 'id'>;
  exercises: EntityTable<Exercise, 'id'>;
  workouts: EntityTable<WorkoutRoute, 'id'>;
  sessions: EntityTable<WorkoutSession, 'id'>;
  meals: EntityTable<Meal, 'id'>;
  entries: EntityTable<MealEntry, 'id'>;
  prep: EntityTable<PrepBatch, 'id'>;
  profile: EntityTable<Profile, 'id'>;
};

db.version(1).stores({
  routes: '++id, date',
  exercises: 'id, name',
  workouts: '++id, name, updatedAt',
  sessions: '++id, startedAt, workoutId',
  meals: '++id, &name, lastUsed',
  entries: '++id, date, createdAt',
  prep: '++id, consumeBy, createdAt',
  profile: 'id',
});

export const TABLES = ['routes', 'exercises', 'workouts', 'sessions', 'meals', 'entries', 'prep', 'profile'] as const;
export type TableName = (typeof TABLES)[number];
