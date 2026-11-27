// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';

/** Inline link with an underline that sweeps in on hover and focus. Works with <a> or a router <Link>. */
export default function TextLink({ as: Component = 'a', className = '', children, ...props }) {
  return <Component {...props} className={cx('ae-link', className)}>{children}</Component>;
}
