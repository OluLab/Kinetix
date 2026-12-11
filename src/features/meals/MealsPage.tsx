import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import type { Meal, MealEntry } from '../../types';
import { useNav } from '../../lib/nav';
import { useProfile } from '../../lib/profile';
import { addDays, isDateKey, prettyDay, today } from '../../lib/format';
import { Button, Card, Chip, Empty, IconButton, Page, Progress, Segmented, toast } from '../../components/ui';
import { RecipeIdeas } from '../recipes/RecipeIdeas';
import { MEAL_TYPES, MealForm, rememberMeal } from './MealForm';

export default function MealsPage() {
  const { consumeIntent } = useNav();
  const [tab, setTab] = useState<'log' | 'ideas'>('log');
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    const i = consumeIntent();
    if (i?.kind === 'log-meal') setFormOpen(true);
    if (i?.kind === 'meal-ideas') setTab('ideas');
  }, [consumeIntent]);

  return (
    <Page title="Meals" action={tab === 'log' ? <Button variant="ghost" onClick={() => setFormOpen(true)}>+ Log</Button> : undefined}>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'log', label: 'Daily log' }, { value: 'ideas', label: 'Meal ideas' }]} />
      {tab === 'log' ? <DailyLog formOpen={formOpen} setFormOpen={setFormOpen} /> : <RecipeIdeas />}
    </Page>
  );
}

function DailyLog({ formOpen, setFormOpen }: { formOpen: boolean; setFormOpen: (v: boolean) => void }) {
  const { goals } = useProfile();
  const [date, setDate] = useState(today());
  const [editing, setEditing] = useState<MealEntry | null>(null);
  const entries = useLiveQuery(() => db.entries.where('date').equals(date).sortBy('createdAt'), [date]);
  const quick = useLiveQuery(() => db.meals.orderBy('lastUsed').reverse().limit(12).toArray(), []);

  const totals = (entries ?? []).reduce(
    (t, e) => ({ calories: t.calories + e.calories, protein: t.protein + e.protein, carbs: t.carbs + e.carbs, fat: t.fat + e.fat }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

  // swipe left/right on the summary card to change day
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchEnd = (e: TouchEvent) => {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) setDate((d) => addDays(d, dx < 0 ? 1 : -1));
  };

  const quickAdd = async (m: Meal) => {
    const { id: _id, uses: _u, lastUsed: _l, ...rest } = m;
    void _id; void _u; void _l;
    await db.entries.add({ ...rest, date, createdAt: Date.now() });
    await rememberMeal(m);
    toast(`Added ${m.name}`);
  };

  return (
    <>
      <div className="flex items-center gap-1">
        <IconButton label="Previous day" onClick={() => setDate(addDays(date, -1))}>‹</IconButton>
        <label className="relative flex min-h-11 flex-1 items-center justify-center rounded-xl font-bold">
          {prettyDay(date)}
          <input type="date" value={date} aria-label="Pick a date"
            onChange={(e) => isDateKey(e.target.value) && setDate(e.target.value)}
            className="absolute inset-0 opacity-0" />
        </label>
        <IconButton label="Next day" onClick={() => setDate(addDays(date, 1))}>›</IconButton>
      </div>

      <Card className="space-y-3">
        <div onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })} onTouchEnd={onTouchEnd} className="space-y-3">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-4xl font-bold tabular-nums">{Math.round(totals.calories)}</span>
              <span className="ml-1 text-zinc-500">kcal</span>
            </div>
            {goals.calories > 0 && (
              <span className={`text-sm font-semibold ${totals.calories > goals.calories ? 'text-red-600' : 'text-zinc-500'}`}>
                {totals.calories > goals.calories ? `${Math.round(totals.calories - goals.calories)} over` : `${Math.round(goals.calories - totals.calories)} left`}
              </span>
            )}
          </div>
          {goals.calories > 0 && <Progress label="Calories" value={totals.calories} max={goals.calories} />}
          <Progress label="Protein" value={totals.protein} max={goals.protein} unit="g" />
          <Progress label="Carbs" value={totals.carbs} max={goals.carbs} unit="g" />
          <Progress label="Fat" value={totals.fat} max={goals.fat} unit="g" />
          {!goals.calories && <p className="text-xs text-zinc-500">Set daily targets in Home → Settings to see progress bars. Swipe here to change day.</p>}
        </div>
      </Card>

      {!!quick?.length && (
        <div>
          <div className="mb-2 text-sm font-semibold text-zinc-500">Quick add</div>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {quick.map((m) => <Chip key={m.id} onClick={() => quickAdd(m)}>+ {m.name} · {m.calories}</Chip>)}
          </div>
        </div>
      )}

      {entries?.length === 0 && (
        <Empty icon="🍽" title={`Nothing logged ${date === today() ? 'today' : 'this day'}`} action={<Button onClick={() => setFormOpen(true)}>Log a meal</Button>} />
      )}

      {MEAL_TYPES.map(({ value, label }) => {
        const list = (entries ?? []).filter((e) => e.type === value);
        if (!list.length) return null;
        const kcal = list.reduce((s, e) => s + e.calories, 0);
        return (
          <section key={value}>
            <div className="mb-2 flex justify-between text-sm font-semibold text-zinc-500">
              <span>{label}</span><span className="tabular-nums">{kcal} kcal</span>
            </div>
            <div className="space-y-2">
              {list.map((e) => (
                <Card key={e.id} onClick={() => setEditing(e)}>
                  <div className="flex items-center gap-3">
                    {e.photo && <img src={e.photo} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />}
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{e.name}</div>
                      <div className="text-sm text-zinc-500 tabular-nums">P {e.protein}g · C {e.carbs}g · F {e.fat}g</div>
                    </div>
                    <div className="font-bold tabular-nums">{e.calories}</div>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        );
      })}

      <MealForm open={formOpen || !!editing} date={date} entry={editing} onClose={() => { setFormOpen(false); setEditing(null); }} />
    </>
  );
}
