import { useCallback, useEffect, useRef, useState } from 'react';
import type { RoutePoint } from '../../types';
import { haversine } from '../../lib/format';
import { keepAwake } from '../../lib/device';

export type RecStatus = 'idle' | 'recording' | 'paused';

const MAX_ACCURACY_M = 35; // ignore fixes worse than this
const MIN_STEP_M = 4; // ignore jitter while standing still
const MAX_SPEED_MS = 12; // ~43 km/h — anything faster on foot is a GPS jump
export const DRAFT_KEY = 'kinetix-route-draft';

export interface Draft {
  points: RoutePoint[];
  distanceM: number;
  durationS: number;
  startedAt: string;
}

/** Turn a GeolocationPositionError into something a human can act on. */
export function geoErrorText(err: GeolocationPositionError | { code: number }) {
  if (err.code === 1)
    return 'Location is blocked. On iPhone: Settings → Privacy & Security → Location Services → turn it on, then set Safari Websites (or this app) to “While Using”. Then come back and try again.';
  if (err.code === 2) return 'Can’t get a GPS fix right now. Step outside or away from tall buildings and try again.';
  return 'GPS is taking a while to respond — still trying…';
}

export function useGeoRecorder() {
  const [status, setStatus] = useState<RecStatus>('idle');
  const [points, setPoints] = useState<RoutePoint[]>([]);
  const [distanceM, setDistance] = useState(0);
  const [elapsedS, setElapsed] = useState(0);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const watchId = useRef<number | null>(null);
  const banked = useRef(0); // seconds from previous (paused) segments
  const segStart = useRef<number | null>(null);
  const startedAt = useRef<string>('');
  const breakNext = useRef(false); // don't add distance across a pause gap
  const pts = useRef<RoutePoint[]>([]);
  const dist = useRef(0);

  const saveDraft = () => {
    const d: Draft = { points: pts.current, distanceM: dist.current, durationS: currentElapsed(), startedAt: startedAt.current };
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch { /* storage full — ignore */ }
  };
  const currentElapsed = () => banked.current + (segStart.current ? (Date.now() - segStart.current) / 1000 : 0);

  const onPos = useCallback((pos: GeolocationPosition) => {
    const { latitude: lat, longitude: lng, accuracy: acc } = pos.coords;
    setAccuracy(acc);
    setError(null);
    if (acc > MAX_ACCURACY_M) return;
    const p: RoutePoint = { lat: +lat.toFixed(6), lng: +lng.toFixed(6), t: pos.timestamp, acc: Math.round(acc) };
    const last = pts.current[pts.current.length - 1];
    if (last && !breakNext.current) {
      const d = haversine(last, p);
      const dt = (p.t - last.t) / 1000;
      if (d < MIN_STEP_M) return;
      if (dt > 0 && d / dt > MAX_SPEED_MS) return;
      dist.current += d;
    }
    breakNext.current = false;
    pts.current = [...pts.current, p];
    setPoints(pts.current);
    setDistance(dist.current);
    saveDraft();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onErr = useCallback((e: GeolocationPositionError) => setError(geoErrorText(e)), []);

  const startWatch = () => {
    if (!('geolocation' in navigator)) {
      setError('This browser has no GPS access. Use “Draw route manually” instead.');
      return false;
    }
    if (!window.isSecureContext) {
      setError('GPS only works over HTTPS. Open the app from its https:// address (see the setup guide), or draw the route manually.');
      return false;
    }
    watchId.current = navigator.geolocation.watchPosition(onPos, onErr, {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 20_000,
    });
    return true;
  };
  const stopWatch = () => {
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
  };

  const start = () => {
    pts.current = [];
    dist.current = 0;
    banked.current = 0;
    breakNext.current = false;
    setPoints([]);
    setDistance(0);
    setElapsed(0);
    setError(null);
    startedAt.current = new Date().toISOString();
    if (!startWatch()) return;
    segStart.current = Date.now();
    setStatus('recording');
    void keepAwake(true);
  };

  const pause = () => {
    stopWatch();
    banked.current = currentElapsed();
    segStart.current = null;
    breakNext.current = true;
    setElapsed(banked.current);
    setStatus('paused');
    saveDraft();
  };

  const resume = () => {
    if (!startWatch()) return;
    segStart.current = Date.now();
    setStatus('recording');
  };

  /** Stop and hand back everything recorded. */
  const finish = (): Draft => {
    stopWatch();
    const d: Draft = { points: pts.current, distanceM: dist.current, durationS: Math.round(currentElapsed()), startedAt: startedAt.current };
    segStart.current = null;
    setStatus('idle');
    void keepAwake(false);
    return d;
  };

  const discard = () => {
    finish();
    localStorage.removeItem(DRAFT_KEY);
    pts.current = [];
    setPoints([]);
    setDistance(0);
    setElapsed(0);
  };

  // tick the clock while recording (timestamp-based, so it survives backgrounding)
  useEffect(() => {
    if (status !== 'recording') return;
    const t = setInterval(() => setElapsed(currentElapsed()), 500);
    return () => clearInterval(t);
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { stopWatch(); void keepAwake(false); }, []);

  return { status, points, distanceM, elapsedS, accuracy, error, start, pause, resume, finish, discard };
}
