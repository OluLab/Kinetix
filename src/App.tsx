import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NavContext, type Intent, type Nav, type Tab } from './lib/nav';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db/db';
import { useProfile, updateProfile } from './lib/profile';
import { Button, Sheet, Toaster, cx } from './components/ui';
import { Disclaimer } from './features/settings/Disclaimer';
import HomePage from './features/home/HomePage';
import WorkoutPage from './features/workout/WorkoutPage';
import MealsPage from './features/meals/MealsPage';
import PrepPage from './features/prep/PrepPage';

// Leaflet (maps) is the heaviest dependency — only load it when Routes is opened.
const RoutesPage = lazy(() => import('./features/routes/RoutesPage'));

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: '⌂' },
  { id: 'routes', label: 'Routes', icon: '🗺' },
  { id: 'workout', label: 'Workout', icon: '💪' },
  { id: 'meals', label: 'Meals', icon: '🍽' },
  { id: 'prep', label: 'Prep', icon: '🥡' },
];

export default function App() {
  const profile = useProfile();
  const stored = useLiveQuery(() => db.profile.get('me'), []);
  const [tab, setTab] = useState<Tab>('home');
  const [intent, setIntent] = useState<Intent | null>(null);
  const intentRef = useRef<Intent | null>(null);

  // ---- theme: system / light / dark ----
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = profile.theme === 'dark' || (profile.theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b0d10' : '#f4f4f5');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [profile.theme]);

  const go = useCallback((t: Tab, i?: Intent) => {
    intentRef.current = i ?? null;
    setIntent(i ?? null);
    setTab(t);
    window.scrollTo({ top: 0 });
  }, []);

  const consumeIntent = useCallback(() => {
    const i = intentRef.current;
    intentRef.current = null;
    if (i) setIntent(null);
    return i;
  }, []);

  const nav: Nav = useMemo(() => ({ tab, intent, go, consumeIntent }), [tab, intent, go, consumeIntent]);

  return (
    <NavContext.Provider value={nav}>
      <div className="mx-auto min-h-full max-w-lg">
        {tab === 'home' && <HomePage />}
        {tab === 'routes' && (
          <Suspense fallback={<p className="safe-top p-6 text-center text-zinc-500">Loading maps…</p>}>
            <RoutesPage />
          </Suspense>
        )}
        {tab === 'workout' && <WorkoutPage />}
        {tab === 'meals' && <MealsPage />}
        {tab === 'prep' && <PrepPage />}
      </div>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/90 backdrop-blur-md dark:border-white/10 dark:bg-zinc-950/90">
        <div className="mx-auto flex max-w-lg">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => go(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className={cx(
                'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition',
                tab === t.id ? 'text-brand' : 'text-zinc-500',
              )}
            >
              <span className={cx('text-xl leading-none transition', tab !== t.id && 'opacity-60 grayscale')}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <Toaster />

      {/* First launch: show the safety disclaimer once. */}
      <Sheet open={!!stored && !stored.disclaimerAccepted} title="Before you start" onClose={() => updateProfile({ disclaimerAccepted: true })}>
        <Disclaimer />
        <Button size="lg" className="w-full" onClick={() => updateProfile({ disclaimerAccepted: true })}>Got it</Button>
      </Sheet>
    </NavContext.Provider>
  );
}
