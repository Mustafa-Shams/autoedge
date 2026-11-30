/**
 * EmptyState — a friendly message when a list is empty (Phase 8: kit look).
 * Same props as before; the action is a split button. `actionTo` (new, optional) makes the action a link.
 */
import { Link } from 'react-router-dom';
import { LogoMark, SlantButton } from '../../ui/kit';

export default function EmptyState({
  icon,
  title = 'Nothing here yet',
  description = '',
  action,
  actionLabel = '',
  actionTo,
  className = '',
}) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-ae border border-dashed border-line px-6 py-14 text-center ${className}`}>
      <div className="mb-5 text-ink-muted">{icon || <span className="block opacity-25"><LogoMark height={64} /></span>}</div>
      <h2 className="ae-display text-2xl uppercase text-ink">{title}</h2>
      {description && <p className="mt-2 max-w-md text-sm text-ink-muted">{description}</p>}
      {actionLabel && (actionTo || action) && (
        actionTo
          ? <SlantButton as={Link} to={actionTo} className="mt-6">{actionLabel}</SlantButton>
          : <SlantButton onClick={action} className="mt-6">{actionLabel}</SlantButton>
      )}
    </div>
  );
}
