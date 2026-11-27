// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useId } from 'react';
import cx from './cx';
import { Alert } from './icons';

/*
 * Form fields with labels, hints and errors wired through aria-describedby.
 * variant "underline" (storefront): 1px ink-muted underline (>= 3:1), 2px accent on focus.
 * variant "boxed" (staff portal): compact bordered box with the same colours.
 * `state="focus"` forces the focused look for the /__ui gallery.
 */
// Layout only; the border colour is chosen once per state below (Tailwind class order must not decide it).
const CONTROL = {
  underline: 'w-full bg-transparent border-0 border-b rounded-none px-0 py-2.5 text-base text-ink '
    + 'placeholder:text-ink-muted/80 focus:border-accent focus:shadow-[0_1px_0_0_var(--ae-accent)] focus-visible:outline-none',
  boxed: 'w-full bg-surface border rounded-ae-sm px-3 py-2 text-sm text-ink '
    + 'placeholder:text-ink-muted/80 focus:border-accent focus:shadow-[0_0_0_1px_var(--ae-accent)] focus-visible:outline-none',
};
const REST = { underline: 'border-ink-muted', boxed: 'border-ink-muted/60' };
const FORCED = {
  underline: 'border-accent shadow-[0_1px_0_0_var(--ae-accent)]',
  boxed: 'border-accent shadow-[0_0_0_1px_var(--ae-accent)]',
};
const ERROR = {
  underline: 'border-danger shadow-[0_1px_0_0_var(--ae-danger)]',
  boxed: 'border-danger shadow-[0_0_0_1px_var(--ae-danger)]',
};

/** Error message: alert icon + text, so errors never rely on colour alone. */
function ErrorText({ id, className = '', children }) {
  return (
    <p id={id} className={cx('flex items-start gap-1.5 text-xs font-medium text-danger', className)}>
      <Alert className="mt-px h-3.5 w-3.5 shrink-0" />
      <span><span className="sr-only">Error: </span>{children}</span>
    </p>
  );
}

function useFieldIds(id, hint, error) {
  const auto = useId();
  const fieldId = id || `f${auto.replace(/:/g, '')}`;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  return { fieldId, hintId, errorId, describedBy: [hintId, errorId].filter(Boolean).join(' ') || undefined };
}

function Wrapper({ label, hint, error, fieldId, hintId, errorId, required, className, children }) {
  return (
    <div className={cx('space-y-1.5', className)}>
      {label && (
        <label htmlFor={fieldId} className="ae-label block text-ink-muted">
          {label}{required && <span className="text-danger" aria-hidden="true"> *</span>}
        </label>
      )}
      {children}
      {hint && !error && <p id={hintId} className="text-xs text-ink-muted">{hint}</p>}
      {error && <ErrorText id={errorId}>{error}</ErrorText>}
    </div>
  );
}

function controlClass(variant, error, state, disabled) {
  const kind = CONTROL[variant] ? variant : 'underline';
  const border = error ? ERROR[kind] : state === 'focus' ? FORCED[kind] : REST[kind];
  return cx(CONTROL[kind], border, disabled && 'cursor-not-allowed opacity-60');
}

export function Input({ label, hint, error, variant = 'underline', state, className, id, required, ...props }) {
  const ids = useFieldIds(id, hint, error);
  return (
    <Wrapper {...ids} label={label} hint={hint} error={error} required={required} className={className}>
      <input id={ids.fieldId} required={required} aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy} className={controlClass(variant, error, state, props.disabled)} {...props} />
    </Wrapper>
  );
}

export function Textarea({ label, hint, error, variant = 'underline', state, className, id, required, rows = 4, ...props }) {
  const ids = useFieldIds(id, hint, error);
  return (
    <Wrapper {...ids} label={label} hint={hint} error={error} required={required} className={className}>
      <textarea id={ids.fieldId} rows={rows} required={required} aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy} className={cx(controlClass(variant, error, state, props.disabled), 'resize-y')} {...props} />
    </Wrapper>
  );
}

export function Select({ label, hint, error, variant = 'underline', state, className, id, required, children, ...props }) {
  const ids = useFieldIds(id, hint, error);
  return (
    <Wrapper {...ids} label={label} hint={hint} error={error} required={required} className={className}>
      <select id={ids.fieldId} required={required} aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy} className={cx(controlClass(variant, error, state, props.disabled), 'appearance-auto')} {...props}>
        {children}
      </select>
    </Wrapper>
  );
}

export function Checkbox({ label, hint, error, className, id, ...props }) {
  const ids = useFieldIds(id, hint, error);
  return (
    <div className={cx('space-y-1', className)}>
      <label htmlFor={ids.fieldId} className="inline-flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-ink">
        <input type="checkbox" id={ids.fieldId} aria-invalid={error ? true : undefined} aria-describedby={ids.describedBy}
          className="h-5 w-5 shrink-0 cursor-pointer rounded-ae-sm border border-ink-muted accent-[var(--ae-accent)]" {...props} />
        <span>{label}</span>
      </label>
      {hint && !error && <p id={ids.hintId} className="pl-8 text-xs text-ink-muted">{hint}</p>}
      {error && <ErrorText id={ids.errorId} className="pl-8">{error}</ErrorText>}
    </div>
  );
}
