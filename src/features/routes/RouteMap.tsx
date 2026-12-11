import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { RoutePoint } from '../../types';

/**
 * Thin Leaflet wrapper. Uses circle markers (no image assets) so it works
 * offline and avoids Leaflet's broken default-icon paths under Vite.
 */
export function RouteMap({ points, follow = false, drawing = false, onTap, className = 'h-72' }: {
  points: RoutePoint[];
  follow?: boolean; // keep panning to the latest point (live recording)
  drawing?: boolean; // manual mode: don't refit the view on every tap
  onTap?: (lat: number, lng: number) => void;
  className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const line = useRef<L.Polyline | null>(null);
  const start = useRef<L.CircleMarker | null>(null);
  const end = useRef<L.CircleMarker | null>(null);
  const tapRef = useRef(onTap);
  tapRef.current = onTap;
  const fitted = useRef(false);

  // create once
  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current, { zoomControl: false }).setView([51.5072, -0.1276], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(m);
    line.current = L.polyline([], { color: '#f97316', weight: 5, opacity: 0.95 }).addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => tapRef.current?.(e.latlng.lat, e.latlng.lng));
    map.current = m;
    // Nothing to show yet? Centre on the user (best effort, silent on failure).
    if (window.isSecureContext) {
      navigator.geolocation?.getCurrentPosition(
        (p) => { if (!fitted.current) m.setView([p.coords.latitude, p.coords.longitude], 16); },
        () => {},
        { maximumAge: 60_000, timeout: 8000 },
      );
    }
    return () => { m.remove(); map.current = null; };
  }, []);

  // redraw the trace whenever points change
  useEffect(() => {
    const m = map.current;
    if (!m || !line.current) return;
    const latlngs = points.map((p) => [p.lat, p.lng] as L.LatLngTuple);
    line.current.setLatLngs(latlngs);
    start.current?.remove();
    end.current?.remove();
    if (!latlngs.length) return;
    start.current = L.circleMarker(latlngs[0], { radius: 7, color: '#fff', weight: 3, fillColor: '#16a34a', fillOpacity: 1 }).addTo(m);
    end.current = L.circleMarker(latlngs[latlngs.length - 1], { radius: 8, color: '#fff', weight: 3, fillColor: '#f97316', fillOpacity: 1 }).addTo(m);
    if (follow) {
      m.setView(latlngs[latlngs.length - 1], Math.max(m.getZoom(), 16), { animate: true });
    } else if (!drawing || !fitted.current) {
      if (latlngs.length > 1) m.fitBounds(line.current.getBounds(), { padding: [28, 28] });
      else m.setView(latlngs[0], Math.max(m.getZoom(), 15));
    }
    fitted.current = true;
  }, [points, follow, drawing]);

  return <div ref={el} className={`z-0 w-full overflow-hidden rounded-2xl ${className}`} />;
}
