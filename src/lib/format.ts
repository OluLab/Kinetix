import type { RoutePoint } from '../types';

// ---------- dates (always local time, YYYY-MM-DD) ----------
export const pad = (n: number) => String(n).padStart(2, '0');
export const toDateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toDateKey(new Date());
export const fromDateKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (k: string, n: number) => {
  const d = fromDateKey(k);
  d.setDate(d.getDate() + n);
  return toDateKey(d);
};
export const daysBetween = (a: string, b: string) =>
  Math.round((fromDateKey(b).getTime() - fromDateKey(a).getTime()) / 86_400_000);
export const isDateKey = (k: string) => /^\d{4}-\d{2}-\d{2}$/.test(k) && !Number.isNaN(fromDateKey(k).getTime());

export function prettyDay(k: string) {
  const diff = daysBetween(today(), k);
  if (diff === 0) return 'Today';
  if (diff === -1) return 'Yesterday';
  if (diff === 1) return 'Tomorrow';
  return fromDateKey(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

// ---------- time ----------
export function clock(totalS: number) {
  const s = Math.max(0, Math.round(totalS));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

// ---------- distance ----------
const R = 6_371_000;
const rad = (d: number) => (d * Math.PI) / 180;

/** Great-circle distance in metres between two GPS points. */
export function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const pathDistance = (pts: RoutePoint[]) =>
  pts.reduce((sum, p, i) => (i ? sum + haversine(pts[i - 1], p) : 0), 0);

const MI = 1609.344;
export const fmtDistance = (m: number, units: 'km' | 'mi') =>
  units === 'mi' ? `${(m / MI).toFixed(2)} mi` : `${(m / 1000).toFixed(2)} km`;

/** Pace per km/mi as m:ss. */
export function fmtPace(m: number, s: number, units: 'km' | 'mi') {
  const unit = units === 'mi' ? MI : 1000;
  if (m < 20 || s < 5) return '–:––';
  const secPer = s / (m / unit);
  if (secPer > 60 * 60) return '–:––';
  return `${clock(secPer)} /${units}`;
}

// ---------- numbers ----------
/** Parse a user-typed number; returns null when empty/invalid/negative/too big. */
export function num(v: string, { max = 100_000, int = false } = {}): number | null {
  if (v.trim() === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > max) return null;
  return int ? Math.round(n) : Math.round(n * 10) / 10;
}
