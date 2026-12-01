import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCompareSuggestions } from '../../api/publicApi';
import { formatDisplayPrice } from '../../utils/formatters';
import { Alert, Button, CarImage, Icons, Skeleton, cx, photoAlt } from '../../ui/kit';
import { MAX_COMPARE } from './compareBarRules';

/*
 * Compare suggestions (rule-based, see backend/app/services/compare_suggestions.py). Cars are only suggested: one tap
 * on "Add to compare" adds that car, nothing is ever added automatically. Used in the compare bar (expandable) and as
 * "Compare with similar" on the car page.
 *
 * SuggestionList is presentational (states: loading, error, ready; empty and fewer-than-four messages) so it can be
 * tested; CompareSuggestions loads the data for a base car, excluding the cars already selected.
 */
export function SuggestionList({ status, items = [], selectedIds = [], onAdd, onRetry, compact = false }) {
  const full = selectedIds.length >= MAX_COMPARE;
  if (status === 'loading') {
    return (
      <ul aria-busy="true" aria-label="Loading suggestions" className={cx('grid gap-3', compact ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 xl:grid-cols-4')}>
        {[0, 1, 2, 3].map((i) => <li key={i}><Skeleton aspect="16 / 9" /><Skeleton lines={2} className="mt-2" /></li>)}
      </ul>
    );
  }
  if (status === 'error') {
    return (
      <Alert tone="error" actions={onRetry && <button type="button" className="ae-link font-semibold" onClick={onRetry}>Retry</button>}>
        Suggestions could not load. Please try again.
      </Alert>
    );
  }
  if (items.length === 0) {
    return <p className="text-sm text-ink-muted">No similar cars to suggest right now. Browse the cars list to pick another one.</p>;
  }
  return (
    <div>
      <ul className={cx('grid gap-3', compact ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 xl:grid-cols-4')}>
        {items.map((car) => {
          const name = `${car.year} ${car.make} ${car.model}`;
          const selected = selectedIds.map(Number).includes(car.vehicle_id);
          return (
            <li key={car.vehicle_id} className="flex min-w-0 gap-3 rounded-ae border border-line bg-surface p-3 sm:flex-col">
              <Link to={`/cars/${car.vehicle_id}`} className="shrink-0" tabIndex={-1} aria-hidden="true">
                <CarImage src={car.main_image_url} preset="thumb" sizes="(min-width: 640px) 240px, 112px" markHeight={24}
                  alt="" className="aspect-video w-28 rounded-ae-sm sm:w-full" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="min-w-0">
                  <Link to={`/cars/${car.vehicle_id}`} className="block truncate text-sm font-semibold text-ink hover:text-accent" title={name}>
                    <span className="sr-only">{photoAlt(name)}: </span>{name}
                  </Link>
                  <p className="ae-tabular text-sm text-ink-muted">{formatDisplayPrice(car.price)}</p>
                </div>
                <ul aria-label="Why it is suggested" className="flex flex-wrap gap-1.5">
                  {car.reasons.map((reason) => (
                    <li key={reason} className="rounded-ae-sm bg-paper-2 px-2 py-0.5 text-xs font-medium text-ink">{reason}</li>
                  ))}
                </ul>
                <Button type="button" size="sm" variant="outline" className="mt-auto self-start"
                  disabled={selected || full} onClick={() => onAdd(car.vehicle_id)}
                  aria-label={selected ? `${name} is in your comparison` : full ? `Compare is full: remove a car to add ${name}` : `Add ${name} to compare`}
                  icon={selected ? <Icons.Check className="h-4 w-4" /> : <Icons.Compare className="h-4 w-4" />}>
                  {selected ? 'Added' : full ? 'Compare is full' : 'Add to compare'}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {items.length < 4 && (
        <p className="mt-2 text-xs text-ink-muted">Only {items.length} similar {items.length === 1 ? 'car is' : 'cars are'} in stock right now.</p>
      )}
    </div>
  );
}

export default function CompareSuggestions({ baseId, selectedIds = [], onAdd, compact = false }) {
  const [state, setState] = useState({ key: null, status: 'loading', items: [] });
  const [attempt, setAttempt] = useState(0);
  const exclude = selectedIds.map(Number).filter((id) => id !== Number(baseId)).sort((a, b) => a - b).join(',');
  const key = `${baseId}|${exclude}|${attempt}`;

  useEffect(() => {
    if (!baseId) return undefined;
    let active = true;
    getCompareSuggestions(baseId, exclude ? exclude.split(',') : [])
      .then((res) => { if (active) setState({ key, status: 'ready', items: res.data || [] }); })
      .catch(() => { if (active) setState({ key, status: 'error', items: [] }); });
    return () => { active = false; };
  }, [baseId, exclude, key]);

  if (!baseId) return null;
  // A new base car, selection or retry shows the loading state until its own answer arrives.
  const status = state.key === key ? state.status : 'loading';
  return (
    <div aria-live="polite">
      <SuggestionList status={status} items={state.items} selectedIds={selectedIds} onAdd={onAdd}
        onRetry={() => setAttempt((n) => n + 1)} compact={compact} />
    </div>
  );
}
