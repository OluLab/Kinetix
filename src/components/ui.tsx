import { useEffect, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes } from 'react';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

// ---------- Page shell ----------
export function Page({ title, action, back, children }: {
  title: string;
  action?: ReactNode;
  back?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="pb-nav min-h-full">
      <header className="safe-top sticky top-0 z-20 bg-zinc-100/85 backdrop-blur-md dark:bg-[#0b0d10]/85">
        <div className="flex h-14 items-center gap-2 px-4">
          {back && (
            <button onClick={back} aria-label="Back" className="-ml-2 grid h-11 w-11 place-items-center rounded-full text-3xl leading-none text-brand active:bg-black/5 dark:active:bg-white/10">
              ‹
            </button>
          )}
          <h1 className="min-w-0 flex-1 truncate text-2xl font-bold tracking-tight">{title}</h1>
          {action}
        </div>
      </header>
      <main className="space-y-4 px-4 pt-2">{children}</main>
    </div>
  );
}

export function Card({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className={cx(
        'block w-full rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-black/5 dark:bg-zinc-900 dark:ring-white/10',
        onClick && 'transition active:scale-[0.99] active:bg-zinc-50 dark:active:bg-zinc-800',
        className,
      )}
    >
      {children}
    </Tag>
  );
}

// ---------- Buttons ----------
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'lg';
};
export function Button({ variant = 'primary', size = 'md', className, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition select-none active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100',
        size === 'lg' && 'min-h-14 rounded-2xl text-lg',
        variant === 'primary' && 'bg-brand text-white active:bg-brand-dark',
        variant === 'secondary' && 'bg-zinc-200 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100',
        variant === 'ghost' && 'text-brand active:bg-black/5 dark:active:bg-white/10',
        variant === 'danger' && 'bg-red-600 text-white',
        className,
      )}
    />
  );
}

export function IconButton({ label, children, onClick }: { label: string; children: ReactNode; onClick: () => void }) {
  return (
    <button aria-label={label} onClick={onClick} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl text-brand active:bg-black/5 dark:active:bg-white/10">
      {children}
    </button>
  );
}

// ---------- Form fields ----------
export function Field({ label, hint, error, className, ...input }: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string | null;
}) {
  return (
    <label className={cx('block min-w-0', className)}>
      <span className="mb-1 block text-sm font-medium text-zinc-600 dark:text-zinc-400">{label}</span>
      <input
        {...input}
        className={cx(
          'h-12 w-full min-w-0 rounded-xl border bg-white px-3 outline-none focus:ring-2 focus:ring-brand dark:bg-zinc-900',
          error ? 'border-red-500' : 'border-zinc-300 dark:border-zinc-700',
        )}
      />
      {error ? <span className="mt-1 block text-sm text-red-600">{error}</span> : hint && <span className="mt-1 block text-sm text-zinc-500">{hint}</span>}
    </label>
  );
}

export function TextArea({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-zinc-600 dark:text-zinc-400">{label}</span>
      <textarea
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        className="w-full rounded-xl border border-zinc-300 bg-white p-3 outline-none focus:ring-2 focus:ring-brand dark:border-zinc-700 dark:bg-zinc-900"
      />
    </label>
  );
}

export function Select<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-medium text-zinc-600 dark:text-zinc-400">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-12 w-full rounded-xl border border-zinc-300 bg-white px-3 outline-none focus:ring-2 focus:ring-brand dark:border-zinc-700 dark:bg-zinc-900"
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-xl bg-zinc-200 p-1 dark:bg-zinc-800" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            'min-h-10 flex-1 rounded-lg px-2 text-sm font-semibold transition',
            o.value === value ? 'bg-white shadow dark:bg-zinc-700' : 'text-zinc-600 dark:text-zinc-400',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ active, children, onClick }: { active?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'min-h-10 shrink-0 rounded-full px-3.5 text-sm font-medium ring-1 transition',
        active ? 'bg-brand text-white ring-brand' : 'bg-white ring-zinc-300 dark:bg-zinc-900 dark:ring-zinc-700',
      )}
    >
      {children}
    </button>
  );
}

/** Big +/- number stepper — easier with a thumb than typing. */
export function Stepper({ label, value, onChange, min = 0, max = 999, step = 1, suffix }: {
  label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{label}</span>
      <div className="flex items-center gap-1">
        <button type="button" aria-label={`Less ${label}`} onClick={() => set(value - step)} className="h-11 w-11 rounded-xl bg-zinc-200 text-xl font-bold dark:bg-zinc-800">−</button>
        <span className="w-16 text-center font-semibold tabular-nums">{value}{suffix}</span>
        <button type="button" aria-label={`More ${label}`} onClick={() => set(value + step)} className="h-11 w-11 rounded-xl bg-zinc-200 text-xl font-bold dark:bg-zinc-800">+</button>
      </div>
    </div>
  );
}

// ---------- Data display ----------
export function Stat({ label, value, big }: { label: string; value: ReactNode; big?: boolean }) {
  return (
    <div className="min-w-0">
      <div className={cx('truncate font-bold tabular-nums tracking-tight', big ? 'text-4xl' : 'text-xl')}>{value}</div>
      <div className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</div>
    </div>
  );
}

export function Progress({ value, max, label, unit = '' }: { value: number; max: number; label: string; unit?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const over = max > 0 && value > max;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className={cx('tabular-nums', over ? 'text-red-600' : 'text-zinc-500')}>
          {Math.round(value)}{unit}{max > 0 && ` / ${max}${unit}`}
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div className={cx('h-full rounded-full transition-all', over ? 'bg-red-500' : 'bg-brand')} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Empty({ icon, title, body, action }: { icon: string; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-zinc-300 px-6 py-10 text-center dark:border-zinc-700">
      <div className="text-4xl">{icon}</div>
      <div className="font-semibold">{title}</div>
      {body && <p className="text-sm text-zinc-500">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'danger'; children: ReactNode }) {
  return (
    <div
      className={cx(
        'rounded-xl p-3 text-sm',
        tone === 'info' && 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
        tone === 'warn' && 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
        tone === 'danger' && 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
      )}
    >
      {children}
    </div>
  );
}

// ---------- Bottom sheet ----------
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/50" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="safe-bottom max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl bg-zinc-50 dark:bg-zinc-950"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-black/5 bg-zinc-50/95 px-4 py-2 backdrop-blur dark:border-white/10 dark:bg-zinc-950/95">
          <h2 className="text-lg font-bold">{title}</h2>
          <Button variant="ghost" onClick={onClose}>Close</Button>
        </div>
        <div className="space-y-4 p-4 pb-6">{children}</div>
      </div>
    </div>
  );
}

// ---------- Toasts ----------
type ToastMsg = { id: number; text: string; tone: 'ok' | 'error' };
const listeners = new Set<(t: ToastMsg) => void>();
let tid = 0;
export const toast = (text: string, tone: 'ok' | 'error' = 'ok') => listeners.forEach((l) => l({ id: ++tid, text, tone }));

export function Toaster() {
  const [items, setItems] = useState<ToastMsg[]>([]);
  useEffect(() => {
    const add = (t: ToastMsg) => {
      setItems((s) => [...s.slice(-1), t]); // max 2 on screen
      setTimeout(() => setItems((s) => s.filter((x) => x.id !== t.id)), t.tone === 'error' ? 5000 : 2500);
    };
    listeners.add(add);
    return () => { listeners.delete(add); };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-4" style={{ bottom: 'calc(4.5rem + env(safe-area-inset-bottom))' }} aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={cx('rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg', t.tone === 'error' ? 'bg-red-600' : 'bg-zinc-900 dark:bg-zinc-700')}>
          {t.text}
        </div>
      ))}
    </div>
  );
}
