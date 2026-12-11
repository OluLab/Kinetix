import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import type { PrepBatch } from '../../types';
import { useNav } from '../../lib/nav';
import { addDays, daysBetween, fromDateKey, today } from '../../lib/format';
import { Button, Card, Empty, Notice, Page, Segmented, Stat, cx, toast } from '../../components/ui';
import { guessMealType, rememberMeal } from '../meals/MealForm';
import { PrepForm } from './PrepForm';
import { freshness, freshnessText, remaining } from './prepRules';

const shortDate = (k: string) => fromDateKey(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

export default function PrepPage() {
  const { go } = useNav();
  const [tab, setTab] = useState<'active' | 'done'>('active');
  const [form, setForm] = useState<{ open: boolean; batch?: PrepBatch }>({ open: false });
  const batches = useLiveQuery(() => db.prep.orderBy('consumeBy').toArray(), []);

  const active = (batches ?? []).filter((b) => remaining(b) > 0);
  const done = (batches ?? []).filter((b) => remaining(b) === 0).reverse();
  const inFridge = active.filter((b) => b.prepped).reduce((s, b) => s + remaining(b), 0);
  const urgent = active.filter((b) => b.prepped && freshness(b) !== 'ok');

  return (
    <Page title="Meal prep" action={<Button variant="ghost" onClick={() => setForm({ open: true })}>+ Batch</Button>}>
      <Card className="grid grid-cols-3 gap-2">
        <Stat label="Portions ready" value={inFridge} />
        <Stat label="Batches" value={active.length} />
        <Stat label="Use soon" value={<span className={urgent.length ? 'text-amber-600' : ''}>{urgent.length}</span>} />
      </Card>

      {urgent.length > 0 && (
        <Notice tone={urgent.some((b) => freshness(b) === 'expired') ? 'danger' : 'warn'}>
          {urgent.map((b) => <div key={b.id}>• <b>{b.name}</b>: {freshnessText[freshness(b)]} ({remaining(b)} left)</div>)}
        </Notice>
      )}

      <Segmented value={tab} onChange={setTab} options={[{ value: 'active', label: `Active (${active.length})` }, { value: 'done', label: 'Finished' }]} />

      {tab === 'active' && (
        <>
          {active.length === 0 && (
            <Empty icon="🥡" title="No prep planned" body="Plan a batch, or grab a recipe from Meal ideas."
              action={<div className="flex flex-col gap-2"><Button onClick={() => setForm({ open: true })}>Plan a batch</Button><Button variant="secondary" onClick={() => go('meals', { kind: 'meal-ideas' })}>Get recipe ideas</Button></div>} />
          )}
          {active.map((b) => <BatchCard key={b.id} b={b} onEdit={() => setForm({ open: true, batch: b })} />)}
          {active.length > 0 && <Button variant="secondary" className="w-full" onClick={() => go('meals', { kind: 'meal-ideas' })}>💡 Find something new to prep</Button>}
        </>
      )}

      {tab === 'done' && (
        <>
          {done.length === 0 && <Empty icon="✅" title="Nothing finished yet" />}
          {done.map((b) => (
            <Card key={b.id}>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{b.name}</div>
                  <div className="text-sm text-zinc-500">Prepped {shortDate(b.prepDate)} · {b.eaten} eaten{b.discarded ? ` · ${b.discarded} binned` : ''}</div>
                </div>
                <Button variant="ghost" onClick={async () => { await db.prep.delete(b.id!); toast('Removed'); }}>Remove</Button>
              </div>
            </Card>
          ))}
        </>
      )}

      <PrepForm open={form.open} batch={form.batch} onClose={() => setForm({ open: false })} />
    </Page>
  );
}

function BatchCard({ b, onEdit }: { b: PrepBatch; onEdit: () => void }) {
  const left = remaining(b);
  const fresh = freshness(b);

  const eatOne = async () => {
    await db.prep.update(b.id!, { eaten: b.eaten + 1 });
    if (b.perPortion) {
      const entry = { date: today(), name: b.name, type: guessMealType(), ...b.perPortion };
      await db.entries.add({ ...entry, prepBatchId: b.id, createdAt: Date.now() });
      await rememberMeal(entry);
      toast(`Enjoy! Logged ${b.perPortion.calories} kcal to Meals`);
    } else toast('Enjoy! (add per-portion macros to auto-log it)');
  };

  const binOne = async () => {
    if (!confirm('Mark one portion as thrown away?')) return;
    await db.prep.update(b.id!, { discarded: b.discarded + 1 });
  };

  const del = async () => {
    if (!confirm(`Delete “${b.name}”?`)) return;
    await db.prep.delete(b.id!);
    toast('Batch deleted');
  };

  return (
    <Card className={cx(b.prepped && fresh === 'expired' && 'ring-2 !ring-red-500', b.prepped && (fresh === 'today' || fresh === 'soon') && 'ring-2 !ring-amber-400')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-semibold">{b.name}</div>
          <div className="text-sm text-zinc-500">
            {b.prepped ? `Prepped ${shortDate(b.prepDate)}` : `Planned for ${shortDate(b.prepDate)}`} · eat by {shortDate(b.consumeBy)}
          </div>
          {b.containers && <div className="text-sm text-zinc-500">📦 {b.containers}</div>}
          {b.perPortion && <div className="text-sm text-zinc-500 tabular-nums">{b.perPortion.calories} kcal · {b.perPortion.protein}g protein per portion</div>}
          {b.notes && <div className="mt-1 text-sm">{b.notes}</div>}
        </div>
        <div className="shrink-0 text-right">
          <div className="text-3xl font-bold tabular-nums">{left}</div>
          <div className="text-xs text-zinc-500">of {b.portions} left</div>
        </div>
      </div>

      {/* portion dots: filled = available, faded = eaten, red = binned */}
      <div className="mt-3 flex flex-wrap gap-1.5" aria-hidden>
        {Array.from({ length: b.portions }, (_, i) => (
          <span key={i} className={cx('h-3 w-3 rounded-full',
            i < b.eaten ? 'bg-zinc-300 dark:bg-zinc-700' : i < b.eaten + b.discarded ? 'bg-red-400' : b.prepped ? 'bg-brand' : 'border-2 border-brand')} />
        ))}
      </div>

      {b.prepped && fresh !== 'ok' && <p className={cx('mt-2 text-sm font-semibold', fresh === 'expired' ? 'text-red-600' : 'text-amber-600')}>{freshnessText[fresh]}</p>}

      <div className="mt-3 grid grid-cols-2 gap-2">
        {b.prepped ? (
          <>
            <Button onClick={eatOne}>🍴 Eat one</Button>
            <Button variant="secondary" onClick={binOne}>🗑 Bin one</Button>
          </>
        ) : (
          <Button className="col-span-2" onClick={async () => {
            // keep the same fridge window, counted from the day it was actually cooked
            const window = Math.max(0, daysBetween(b.prepDate, b.consumeBy));
            await db.prep.update(b.id!, { prepped: true, prepDate: today(), consumeBy: addDays(today(), window) });
            toast('Marked as prepped');
          }}>✓ Mark as prepped</Button>
        )}
        <Button variant="ghost" onClick={onEdit}>Edit</Button>
        <Button variant="ghost" className="!text-red-600" onClick={del}>Delete</Button>
      </div>
    </Card>
  );
}
