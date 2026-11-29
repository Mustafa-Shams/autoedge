// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import { LogoMark } from './Logo';

/**
 * EmptyState: a dashed panel with a faded shield (or a given icon), a serif heading, a line of text and an
 * optional action (pass a SlantButton). `compact` for widgets inside cards.
 */
export default function EmptyState({ title, description, icon, action, compact = false, headingLevel = 2, className = '' }) {
  const H = `h${headingLevel}`;
  return (
    <div className={cx('flex flex-col items-center justify-center rounded-ae border border-dashed border-line text-center',
      compact ? 'px-4 py-8' : 'px-6 py-14', className)}>
      <div className="mb-4 text-ink-muted">{icon || <span className="block opacity-25"><LogoMark height={compact ? 40 : 56} /></span>}</div>
      <H className={cx('ae-display uppercase text-ink', compact ? 'text-lg' : 'text-2xl')}>{title}</H>
      {description && <p className="mt-2 max-w-md text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
