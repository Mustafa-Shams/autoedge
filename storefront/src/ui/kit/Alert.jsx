// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import IconButton from './IconButton';
import { Alert as AlertIcon, Check, Close, Info, Warning } from './icons';

/*
 * Notice box on the light surface. tone: info | success | warning | error. Every tone has its own icon, so the meaning
 * never depends on colour. error uses role="alert" (announced at once); the others use role="status".
 * Optional title, actions (links/buttons under the text) and onDismiss (44px close button).
 */
const TONES = {
  info: { box: 'border-info/30 bg-info/5', icon: Info, text: 'text-info' },
  success: { box: 'border-success/30 bg-success/5', icon: Check, text: 'text-success' },
  warning: { box: 'border-warning/30 bg-warning/5', icon: Warning, text: 'text-warning' },
  error: { box: 'border-danger/30 bg-danger/5', icon: AlertIcon, text: 'text-danger' },
};

export default function Alert({ tone = 'info', title, actions, onDismiss, className = '', children, ...props }) {
  const t = TONES[tone] || TONES.info;
  const Icon = t.icon;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} {...props}
      className={cx('flex items-start gap-3 rounded-ae-sm border px-4 py-3 text-sm text-ink', t.box, className)}>
      <Icon className={cx('mt-0.5 h-5 w-5 shrink-0', t.text)} />
      <div className="min-w-0 flex-1">
        {title && <p className={cx('font-semibold', t.text)}>{title}</p>}
        {children && <div className={cx(title && 'mt-0.5', 'leading-relaxed')}>{children}</div>}
        {actions && <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">{actions}</div>}
      </div>
      {onDismiss && (
        <IconButton label="Dismiss" onClick={onDismiss} className="-my-2 -mr-2"><Close className="h-4 w-4" /></IconButton>
      )}
    </div>
  );
}
