import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { useNav } from '../../lib/nav';
import { useProfile } from '../../lib/profile';
import { fmtDistance, today } from '../../lib/format';
import { Button, Card, IconButton, Notice, Page, Progress, Stat } from '../../components/ui';
import { SettingsPage } from '../settings/SettingsPage';
import { freshness, remaining } from '../prep/prepRules';

export default function HomePage() {
  const { go, consumeIntent } = useNav();
  const profile = useProfile();
  const [settings, setSettings] = useState(false);

  useEffect(() => { if (consumeIntent()?.kind === 'settings') setSettings(true); }, [consumeIntent]);

  const weekAgo = Date.now() - 7 * 86_400_000;
  const todayEntries = useLiveQuery(() => db.entries.where('date').equals(today()).toArray(), []);
  const sessions = useLiveQuery(() => db.sessions.where('startedAt').above(weekAgo).toArray(), []);
  const routes = useLiveQuery(() => db.routes.toArray(), []);
  const prep = useLiveQuery(() => db.prep.toArray(), []);
  const featured = useLiveQuery(() => db.workouts.orderBy('updatedAt').reverse().toArray().then((w) => w.find((x) => /soldier/i.test(x.name)) ?? w[0]), []);

  if (settings) return <SettingsPage onBack={() => setSettings(false)} />;

  const kcal = (todayEntries ?? []).reduce((s, e) => s + e.calories, 0);
  const protein = (todayEntries ?? []).reduce((s, e) => s + e.protein, 0);
  const weekDist = (routes ?? []).filter((r) => new Date(r.date).getTime() >= weekAgo).reduce((s, r) => s + r.distanceM, 0);
  const ready = (prep ?? []).filter((b) => b.prepped && remaining(b) > 0);
  const urgent = ready.filter((b) => freshness(b) !== 'ok');
  const h = new Date().getHours();
  const hello = h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Evening';
  const installed = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;

  return (
    <Page title={`${hello}${profile.name ? `, ${profile.name}` : ''}`} action={<IconButton label="Settings" onClick={() => setSettings(true)}>⚙︎</IconButton>}>
      {featured && (
        <div className="rounded-2xl bg-gradient-to-br from-orange-500 to-orange-700 p-4 text-white shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-white/80">Today’s challenge</div>
          <div className="mt-1 text-2xl font-bold">{featured.name}</div>
          <p className="mt-1 text-sm text-white/85">{featured.description ?? `${featured.rounds} rounds`}</p>
          <Button size="lg" className="mt-3 w-full !bg-white !text-orange-700" onClick={() => go('workout', { kind: 'play-workout', id: featured.id! })}>▶ Start</Button>
        </div>
      )}

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Today’s food</h2>
          <Button variant="ghost" onClick={() => go('meals', { kind: 'log-meal' })}>+ Log</Button>
        </div>
        {profile.goals.calories > 0
          ? <Progress label="Calories" value={kcal} max={profile.goals.calories} />
          : <Stat label="kcal today" value={Math.round(kcal)} />}
        {profile.goals.protein > 0 && <Progress label="Protein" value={protein} max={profile.goals.protein} unit="g" />}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card onClick={() => go('workout')}><Stat label="Workouts (7d)" value={sessions?.length ?? 0} /></Card>
        <Card onClick={() => go('routes')}><Stat label="Distance (7d)" value={fmtDistance(weekDist, profile.units)} /></Card>
        <Card onClick={() => go('prep')}><Stat label="Prepped portions" value={ready.reduce((s, b) => s + remaining(b), 0)} /></Card>
        <Card onClick={() => go('meals', { kind: 'meal-ideas' })}><Stat label="What to cook?" value="💡 Ideas" /></Card>
      </div>

      {urgent.length > 0 && (
        <button className="block w-full text-left" onClick={() => go('prep')}>
          <Notice tone="warn">🥡 {urgent.length} prep batch{urgent.length > 1 ? 'es' : ''} to eat soon: {urgent.map((b) => b.name).join(', ')}</Notice>
        </button>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => go('routes', { kind: 'record-route' })}>● Record a route</Button>
        <Button variant="secondary" onClick={() => go('meals', { kind: 'log-meal' })}>🍽 Log a meal</Button>
      </div>

      {!installed && (
        <Notice>Tip: in Safari tap <b>Share → Add to Home Screen</b> to install Kinetix like an app (works offline, full screen).</Notice>
      )}
    </Page>
  );
}
