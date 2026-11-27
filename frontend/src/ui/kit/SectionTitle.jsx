// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';

/*
 * Serif uppercase section heading with optional eyebrow label and large faint number.
 * `level` picks the heading element (keep one h1 per page). `size`: hero | section | page.
 */
const SIZES = { hero: 'ae-hero-title', section: 'ae-section-title', page: 'ae-page-title' };

export default function SectionTitle({
  level = 2, size = 'section', eyebrow, number, align = 'left', tone = 'light', className = '', children,
}) {
  const Heading = `h${level}`;
  const dark = tone === 'dark';
  return (
    <div className={cx('relative', align === 'center' && 'text-center', className)}>
      {number && (
        <span aria-hidden="true" className={cx('ae-display pointer-events-none absolute -top-6 select-none text-[4.5rem] leading-none',
          align === 'center' ? 'left-1/2 -translate-x-1/2' : '-left-1', dark ? 'text-white/10' : 'text-ink/[0.07]')}>
          {number}
        </span>
      )}
      {eyebrow && <p className={cx('ae-label relative mb-3', dark ? 'text-night-muted' : 'text-ink-muted')}>{eyebrow}</p>}
      <Heading className={cx('ae-display relative', SIZES[size] || SIZES.section, dark ? 'text-white' : 'text-ink')}>{children}</Heading>
    </div>
  );
}
