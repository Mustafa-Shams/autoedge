import { useEffect, useRef, useState } from 'react';
import { DIRECTIONS_URL, SHOWROOM } from '../../config/showroom';
import { Icons, cx } from '../../ui/kit';

/*
 * ShowroomMap — the demo location on OpenStreetMap tiles with Leaflet (no API key, no billing).
 * - Lazy: Leaflet and its CSS are downloaded only when the map scrolls near the viewport.
 * - Look: tiles are greyed by a CSS filter (.ae-map, index.css) to sit with the theme; the marker is the AutoEdge
 *   shield (/favicon.svg). The required "© OpenStreetMap contributors" attribution is shown on the map.
 * - Access: the map has a name and a text description; it can be focused and moved with the arrow keys and +/-;
 *   the marker is a keyboard-focusable button that opens the address. Mouse-wheel zoom is off so the page scrolls.
 * - Failure: if Leaflet or the tiles cannot load, only the address card is shown.
 * Below the map: "Demo location, not a real showroom" and a "Get directions" link (new tab, noopener).
 */
const TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

export function AddressCard({ tone = 'light', className = '' }) {
  const dark = tone === 'dark';
  return (
    <div className={cx('rounded-ae border p-5', dark ? 'border-night-2 bg-night-2 text-white' : 'border-line bg-surface text-ink', className)}>
      <p className="flex items-start gap-3 text-sm">
        <Icons.MapPin className={cx('mt-0.5 h-5 w-5 shrink-0', dark ? 'text-accent-on-dark' : 'text-accent')} />
        <span>
          <span className="block font-semibold">{SHOWROOM.address}</span>
          <span className={cx('block', dark ? 'text-night-muted' : 'text-ink-muted')}>{SHOWROOM.mapNote}</span>
        </span>
      </p>
      <DirectionsLink tone={tone} className="mt-3" />
    </div>
  );
}

function DirectionsLink({ tone = 'light', className = '' }) {
  return (
    <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer"
      className={cx('inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline',
        tone === 'dark' ? 'text-accent-on-dark' : 'text-accent', className)}>
      Get directions<span className="sr-only"> (opens OpenStreetMap in a new tab)</span>
      <Icons.ChevronRight className="h-4 w-4" />
    </a>
  );
}

export default function ShowroomMap({ tone = 'light', className = '', height = 'h-72 sm:h-80' }) {
  const box = useRef(null);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);

  // 1. Wait until the map is close to the viewport.
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      const timer = setTimeout(() => setVisible(true), 0);
      return () => clearTimeout(timer);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: '200px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 2. Then load Leaflet and draw the map.
  useEffect(() => {
    if (!visible || failed) return undefined;
    let map;
    let cancelled = false;
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]).then(([{ default: L }]) => {
      if (cancelled || !box.current) return;
      const { lat, lng, zoom } = SHOWROOM.location;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      map = L.map(box.current, {
        center: [lat, lng], zoom, scrollWheelZoom: false, keyboard: true,
        zoomAnimation: !reduced, fadeAnimation: !reduced, markerZoomAnimation: !reduced,
      });
      let loaded = 0;
      let errors = 0;
      L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19 })
        .on('tileload', () => { loaded += 1; })
        .on('tileerror', () => { errors += 1; if (errors >= 4 && loaded === 0) setFailed(true); })
        .addTo(map);
      const shield = L.divIcon({
        className: 'ae-map-marker',
        html: '<img src="/favicon.svg" alt="" width="36" height="40" />',
        iconSize: [36, 40], iconAnchor: [18, 40], popupAnchor: [0, -38],
      });
      L.marker([lat, lng], { icon: shield, keyboard: true, title: 'AutoEdge demo location', alt: 'AutoEdge demo location' })
        .addTo(map)
        .bindPopup(`<strong>AutoEdge Showroom</strong><br>${SHOWROOM.address}<br><em>${SHOWROOM.mapNote}</em>`);
      // No tile at all after a while (offline, blocked): fall back to the address card.
      setTimeout(() => { if (!cancelled && loaded === 0) setFailed(true); }, 8000);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; map?.remove(); };
  }, [visible, failed]);

  if (failed) return <AddressCard tone={tone} className={className} />;

  return (
    <figure className={cx('m-0', className)}>
      <div ref={box} role="region" tabIndex={0}
        aria-label={`Map of the AutoEdge demo location: ${SHOWROOM.address}. Use the arrow keys to move the map and plus or minus to zoom.`}
        className={cx('ae-map relative z-0 w-full overflow-hidden rounded-ae border', tone === 'dark' ? 'border-night-2 bg-night-2' : 'border-line bg-paper-2', height)}>
        {!visible && <span className="sr-only">The map loads when it scrolls into view.</span>}
      </div>
      <figcaption className={cx('mt-2 flex flex-wrap items-center justify-between gap-x-4 text-sm', tone === 'dark' ? 'text-night-muted' : 'text-ink-muted')}>
        <span>{SHOWROOM.mapNote}</span>
        <DirectionsLink tone={tone} />
      </figcaption>
    </figure>
  );
}
