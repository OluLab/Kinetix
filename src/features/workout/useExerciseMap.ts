import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import type { Exercise } from '../../types';

/** Live id -> Exercise lookup, shared by the list, editor and player. */
export function useExerciseMap() {
  const list = useLiveQuery(() => db.exercises.toArray(), []);
  return useMemo(() => new Map<string, Exercise>((list ?? []).map((e) => [e.id, e])), [list]);
}
