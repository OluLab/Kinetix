import { createContext, useContext } from 'react';

export type Tab = 'home' | 'routes' | 'workout' | 'meals' | 'prep';

/** Optional "deep link" a page reads once when it opens (e.g. start a workout). */
export type Intent =
  | { kind: 'play-workout'; id: number }
  | { kind: 'record-route' }
  | { kind: 'log-meal' }
  | { kind: 'meal-ideas' }
  | { kind: 'settings' };

export interface Nav {
  tab: Tab;
  intent: Intent | null;
  go: (tab: Tab, intent?: Intent) => void;
  consumeIntent: () => Intent | null;
}

export const NavContext = createContext<Nav | null>(null);

export function useNav() {
  const nav = useContext(NavContext);
  if (!nav) throw new Error('useNav must be used inside <NavContext>');
  return nav;
}
