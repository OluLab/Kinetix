import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { DEFAULT_PROFILE } from '../db/seed';
import type { Profile } from '../types';

/** Live profile/settings; falls back to defaults until IndexedDB answers. */
export function useProfile(): Profile {
  return useLiveQuery(() => db.profile.get('me'), []) ?? DEFAULT_PROFILE;
}

export async function updateProfile(patch: Partial<Omit<Profile, 'id'>>) {
  const current = (await db.profile.get('me')) ?? DEFAULT_PROFILE;
  await db.profile.put({ ...current, ...patch, id: 'me' });
}
