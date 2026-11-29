// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';

/*
 * Serif uppercase section heading with optional eyebrow label and a large faint number.
 * The number sits in its own column beside the text (never behind it), so it cannot overlap, clip or reduce the
 * legibility of the heading at any width. `level` picks the heading element (keep one h1 per page).
 * size: hero | section | page.
 */
const SIZES = { hero: 'ae-hero-title', section: 'ae-section-title', page: 'ae-page-title' };

export default function SectionTitle({
  level = 2, size = 'section', eyebrow, number, align = 'left', tone = 'light', className = '', children,
}) {
  const Heading = `h${level}`;
  const dark = tone === 'dark';
  const text = (
    <div className={cx('min-w-0', align === 'center' && 'text-center')}>
      {eyebrow && <p className={cx('ae-label mb-3', dark ? 'text-night-muted' : 'text-ink-muted')}>{eyebrow}</p>}
      <Heading className={cx('ae-display', SIZES[size] || SIZES.section, dark ? 'text-white' : 'text-ink')}>{children}</Heading>
    </div>
  );
  if (!number) return <div className={className}>{text}</div>;
  return (
    <div className={cx('flex items-end gap-4 sm:gap-6', align === 'center' && 'justify-center', className)}>
      {/* Decorative number: drawn with CSS content so it is not page text (screen readers and contrast checks skip it). */}
      <span aria-hidden="true" data-ae-deco={number} className={cx('ae-deco ae-display shrink-0 select-none leading-[0.8] text-[2.75rem] sm:text-[4rem]',
        dark ? 'text-white/15' : 'text-ink/10')} />
      {text}
    </div>
  );
}
