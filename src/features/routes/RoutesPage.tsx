import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import type { Route, RoutePoint } from '../../types';
import { useNav } from '../../lib/nav';
import { useProfile } from '../../lib/profile';
import { clock, fmtDistance, fmtPace, num, pathDistance } from '../../lib/format';
import { Button, Card, Empty, Field, Notice, Page, Stat, TextArea, toast } from '../../components/ui';
import { RouteMap } from './RouteMap';
import { DRAFT_KEY, useGeoRecorder, type Draft } from './useGeoRecorder';

type View = { v: 'list' } | { v: 'record' } | { v: 'manual' } | { v: 'detail'; id: number } | { v: 'save'; draft: Draft; source: Route['source'] };

export default function RoutesPage() {
  const { consumeIntent } = useNav();
  const [view, setView] = useState<View>({ v: 'list' });

  useEffect(() => {
    if (consumeIntent()?.kind === 'record-route') setView({ v: 'record' });
  }, [consumeIntent]);

  const back = () => setView({ v: 'list' });
  switch (view.v) {
    case 'record': return <Recorder onCancel={back} onDone={(draft) => setView({ v: 'save', draft, source: 'gps' })} />;
    case 'manual': return <ManualRoute onCancel={back} onDone={(draft) => setView({ v: 'save', draft, source: 'manual' })} />;
    case 'save': return <SaveRoute draft={view.draft} source={view.source} onCancel={back} onSaved={(id) => setView({ v: 'detail', id })} />;
    case 'detail': return <RouteDetail id={view.id} onBack={back} />;
    default: return <RouteList open={(id) => setView({ v: 'detail', id })} record={() => setView({ v: 'record' })} manual={() => setView({ v: 'manual' })} recover={(draft) => setView({ v: 'save', draft, source: 'gps' })} />;
  }
}

// ---------------------------------------------------------------------------

function RouteList({ open, record, manual, recover }: {
  open: (id: number) => void; record: () => void; manual: () => void; recover: (d: Draft) => void;
}) {
  const { units } = useProfile();
  const routes = useLiveQuery(() => db.routes.orderBy('date').reverse().toArray(), []);
  const [draft, setDraft] = useState<Draft | null>(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null') as Draft | null;
      return d && d.points?.length > 1 ? d : null;
    } catch { return null; }
  });

  const weekAgo = Date.now() - 7 * 86_400_000;
  const week = (routes ?? []).filter((r) => new Date(r.date).getTime() >= weekAgo);
  const weekDist = week.reduce((s, r) => s + r.distanceM, 0);

  return (
    <Page title="Routes">
      {draft && (
        <Notice tone="warn">
          <p className="mb-2 font-semibold">Unsaved recording found ({fmtDistance(draft.distanceM, units)}, {clock(draft.durationS)}).</p>
          <div className="flex gap-2">
            <Button onClick={() => recover(draft)}>Save it</Button>
            <Button variant="secondary" onClick={() => { localStorage.removeItem(DRAFT_KEY); setDraft(null); }}>Discard</Button>
          </div>
        </Notice>
      )}

      <Button size="lg" className="w-full" onClick={record}>● Start recording</Button>
      <Button variant="secondary" className="w-full" onClick={manual}>✎ Draw a route manually</Button>

      {!!routes?.length && (
        <Card className="grid grid-cols-2 gap-3">
          <Stat label="Last 7 days" value={fmtDistance(weekDist, units)} />
          <Stat label="Routes this week" value={week.length} />
        </Card>
      )}

      {routes && routes.length === 0 && (
        <Empty icon="🗺" title="No routes yet" body="Record a walk or run with GPS, or draw one on the map." />
      )}

      <div className="space-y-2">
        {routes?.map((r) => (
          <Card key={r.id} onClick={() => open(r.id!)}>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate font-semibold">{r.name}</div>
                <div className="text-sm text-zinc-500">
                  {new Date(r.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
                  {r.source === 'manual' && ' · drawn'}
                </div>
              </div>
              <div className="text-right tabular-nums">
                <div className="font-bold">{fmtDistance(r.distanceM, units)}</div>
                <div className="text-sm text-zinc-500">{clock(r.durationS)} · {fmtPace(r.distanceM, r.durationS, units)}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </Page>
  );
}

// ---------------------------------------------------------------------------

function Recorder({ onCancel, onDone }: { onCancel: () => void; onDone: (d: Draft) => void }) {
  const { units } = useProfile();
  const rec = useGeoRecorder();

  const stop = () => {
    const d = rec.finish();
    if (d.points.length < 2) {
      toast('Not enough GPS points to save a route yet.', 'error');
      localStorage.removeItem(DRAFT_KEY);
      return;
    }
    onDone(d);
  };

  const cancel = () => {
    if (rec.status !== 'idle' && rec.points.length > 1 && !confirm('Discard this recording?')) return;
    rec.discard();
    onCancel();
  };

  return (
    <Page title={rec.status === 'idle' ? 'New route' : rec.status === 'paused' ? 'Paused' : 'Recording…'} back={cancel}>
      <RouteMap points={rec.points} follow={rec.status === 'recording'} className="h-[42dvh]" />

      <Card className="grid grid-cols-3 gap-2">
        <Stat label="Distance" value={fmtDistance(rec.distanceM, units)} />
        <Stat label="Time" value={clock(rec.elapsedS)} />
        <Stat label="Avg pace" value={fmtPace(rec.distanceM, rec.elapsedS, units).replace(` /${units}`, '')} />
      </Card>

      {rec.accuracy != null && rec.status !== 'idle' && (
        <p className={`text-center text-sm ${rec.accuracy > 35 ? 'text-amber-600' : 'text-zinc-500'}`}>
          GPS accuracy ±{Math.round(rec.accuracy)} m{rec.accuracy > 35 && ' — waiting for a better signal'}
        </p>
      )}
      {rec.error && <Notice tone="danger">{rec.error}</Notice>}

      {rec.status === 'idle' && (
        <>
          <Button size="lg" className="w-full" onClick={rec.start}>● Start</Button>
          <Notice>Keep the app open while recording — iPhone pauses web apps when you lock the screen or switch apps. The screen will stay on while recording.</Notice>
        </>
      )}
      {rec.status === 'recording' && (
        <div className="grid grid-cols-2 gap-2">
          <Button size="lg" variant="secondary" onClick={rec.pause}>❚❚ Pause</Button>
          <Button size="lg" variant="danger" onClick={stop}>■ Finish</Button>
        </div>
      )}
      {rec.status === 'paused' && (
        <div className="grid grid-cols-2 gap-2">
          <Button size="lg" onClick={rec.resume}>▶ Resume</Button>
          <Button size="lg" variant="danger" onClick={stop}>■ Finish</Button>
        </div>
      )}
    </Page>
  );
}

// ---------------------------------------------------------------------------

function ManualRoute({ onCancel, onDone }: { onCancel: () => void; onDone: (d: Draft) => void }) {
  const { units } = useProfile();
  const [pts, setPts] = useState<RoutePoint[]>([]);
  const [minutes, setMinutes] = useState('');
  const dist = pathDistance(pts);
  const mins = num(minutes, { max: 24 * 60 });

  return (
    <Page title="Draw route" back={onCancel}>
      <Notice>Tap the map to drop points along your route. Pinch to zoom.</Notice>
      <RouteMap points={pts} drawing onTap={(lat, lng) => setPts((p) => [...p, { lat: +lat.toFixed(6), lng: +lng.toFixed(6), t: Date.now() }])} className="h-[45dvh]" />
      <div className="flex items-center justify-between">
        <Stat label="Distance" value={fmtDistance(dist, units)} />
        <div className="flex gap-2">
          <Button variant="secondary" disabled={!pts.length} onClick={() => setPts((p) => p.slice(0, -1))}>Undo</Button>
          <Button variant="secondary" disabled={!pts.length} onClick={() => setPts([])}>Clear</Button>
        </div>
      </div>
      <Field label="How long did it take? (minutes)" inputMode="decimal" value={minutes} onChange={(e) => setMinutes(e.target.value)}
        error={minutes && mins === null ? 'Enter minutes as a number, e.g. 32' : null} />
      <Button size="lg" className="w-full" disabled={pts.length < 2 || !mins}
        onClick={() => onDone({ points: pts, distanceM: dist, durationS: Math.round(mins! * 60), startedAt: new Date().toISOString() })}>
        Continue
      </Button>
    </Page>
  );
}

// ---------------------------------------------------------------------------

function SaveRoute({ draft, source, onCancel, onSaved }: { draft: Draft; source: Route['source']; onCancel: () => void; onSaved: (id: number) => void }) {
  const { units } = useProfile();
  const start = new Date(draft.startedAt || Date.now());
  const defaultName = `${start.getHours() < 12 ? 'Morning' : start.getHours() < 17 ? 'Afternoon' : 'Evening'} ${draft.distanceM > 3000 ? 'run' : 'walk'}`;
  const [name, setName] = useState(defaultName);
  const [notes, setNotes] = useState('');

  const save = async () => {
    const id = await db.routes.add({
      name: name.trim() || defaultName,
      notes: notes.trim() || undefined,
      date: start.toISOString(),
      points: draft.points,
      distanceM: Math.round(draft.distanceM),
      durationS: Math.round(draft.durationS),
      source,
    });
    localStorage.removeItem(DRAFT_KEY);
    toast('Route saved');
    onSaved(id as number);
  };

  return (
    <Page title="Save route" back={() => { if (confirm('Discard this route?')) { localStorage.removeItem(DRAFT_KEY); onCancel(); } }}>
      <RouteMap points={draft.points} className="h-56" />
      <Card className="grid grid-cols-3 gap-2">
        <Stat label="Distance" value={fmtDistance(draft.distanceM, units)} />
        <Stat label="Time" value={clock(draft.durationS)} />
        <Stat label="Pace" value={fmtPace(draft.distanceM, draft.durationS, units).replace(` /${units}`, '')} />
      </Card>
      <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
      <TextArea label="Notes (optional)" value={notes} onChange={setNotes} placeholder="How did it feel?" />
      <Button size="lg" className="w-full" onClick={save}>Save route</Button>
    </Page>
  );
}

// ---------------------------------------------------------------------------

function RouteDetail({ id, onBack }: { id: number; onBack: () => void }) {
  const { units } = useProfile();
  const route = useLiveQuery(() => db.routes.get(id), [id]);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');

  if (!route) return <Page title="Route" back={onBack}><p className="text-zinc-500">Loading…</p></Page>;

  const del = async () => {
    if (!confirm(`Delete “${route.name}”?`)) return;
    await db.routes.delete(id);
    toast('Route deleted');
    onBack();
  };

  return (
    <Page title={route.name} back={onBack}>
      <RouteMap points={route.points} className="h-[40dvh]" />
      <p className="text-sm text-zinc-500">
        {new Date(route.date).toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
      </p>
      <Card className="grid grid-cols-3 gap-2">
        <Stat label="Distance" value={fmtDistance(route.distanceM, units)} />
        <Stat label="Time" value={clock(route.durationS)} />
        <Stat label="Pace" value={fmtPace(route.distanceM, route.durationS, units).replace(` /${units}`, '')} />
      </Card>

      {editing ? (
        <Card className="space-y-3">
          <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          <TextArea label="Notes" value={notes} onChange={setNotes} />
          <div className="flex gap-2">
            <Button onClick={async () => { await db.routes.update(id, { name: name.trim() || route.name, notes: notes.trim() || undefined }); setEditing(false); }}>Save</Button>
            <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </Card>
      ) : (
        <>
          {route.notes && <Card><p className="whitespace-pre-wrap">{route.notes}</p></Card>}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => { setName(route.name); setNotes(route.notes ?? ''); setEditing(true); }}>Edit</Button>
            <Button variant="danger" onClick={del}>Delete</Button>
          </div>
        </>
      )}
      <p className="text-center text-xs text-zinc-500">{route.points.length} points · {route.source === 'gps' ? 'recorded with GPS' : 'drawn manually'}</p>
    </Page>
  );
}
