// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useId, useState } from 'react';
import cx from './cx';
import { Alert, Eye, EyeOff, Star } from './icons';
import { countText, ratingText } from './text';
import { VIN_LENGTH, VIN_MESSAGE, isValidVin, vinWhileTyping } from '../../utils/vin';

/*
 * Form fields with labels, hints and errors wired through aria-describedby and aria-invalid.
 * variant "underline" (storefront): 1px ink-muted underline (>= 3:1), 2px accent on focus, plus a focus ring.
 * variant "boxed" (staff portal): compact bordered box with the same colours.
 * Errors: alert icon + text in the danger colour, announced (role="alert"), never colour alone.
 * Controls are at least 44px tall. `state="focus"` forces the focused look for the /__ui gallery.
 */
// Layout only; the border colour is chosen once per state below (Tailwind class order must not decide it).
const RING = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const CONTROL = {
  underline: 'w-full min-h-[44px] bg-transparent border-0 border-b rounded-none px-0 py-2.5 text-base text-ink '
    + 'placeholder:text-ink-muted/80 focus:border-accent focus:shadow-[0_1px_0_0_var(--ae-accent)] ' + RING,
  boxed: 'w-full min-h-[44px] bg-surface border rounded-ae-sm px-3 py-2 text-sm text-ink '
    + 'placeholder:text-ink-muted/80 focus:border-accent focus:shadow-[0_0_0_1px_var(--ae-accent)] ' + RING,
};
const REST = { underline: 'border-ink-muted', boxed: 'border-ink-muted/60' };
const FORCED = {
  underline: 'border-accent shadow-[0_1px_0_0_var(--ae-accent)] outline outline-2 outline-offset-2 outline-focus',
  boxed: 'border-accent shadow-[0_0_0_1px_var(--ae-accent)] outline outline-2 outline-offset-2 outline-focus',
};
const ERROR = {
  underline: 'border-danger shadow-[0_1px_0_0_var(--ae-danger)]',
  boxed: 'border-danger shadow-[0_0_0_1px_var(--ae-danger)]',
};

/** Error message: alert icon + text, so errors never rely on colour alone. Announced when it appears. */
export function ErrorText({ id, className = '', children }) {
  return (
    <p id={id} role="alert" className={cx('flex items-start gap-1.5 text-sm font-medium text-danger', className)}>
      <Alert className="mt-0.5 h-4 w-4 shrink-0" />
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

function LabelText({ label, required, optional }) {
  return (
    <>
      {label}
      {required && <span className="text-danger" aria-hidden="true"> *</span>}
      {optional && <span className="normal-case tracking-normal text-ink-muted"> (optional)</span>}
    </>
  );
}

function Wrapper({ label, hint, error, fieldId, hintId, errorId, required, optional, aside, className, children }) {
  return (
    <div className={cx('space-y-1.5', className)}>
      {(label || aside) && (
        <div className="flex items-baseline justify-between gap-3">
          {label && <label htmlFor={fieldId} className="ae-label block text-ink-muted"><LabelText label={label} required={required} optional={optional} /></label>}
          {aside}
        </div>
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

/** Text input. `trailing` renders inside the right edge (e.g. a status icon). */
export function Input({ label, hint, error, variant = 'underline', state, className, id, required, optional, trailing, ...props }) {
  const ids = useFieldIds(id, hint, error);
  const input = (
    <input id={ids.fieldId} required={required} aria-invalid={error ? true : undefined}
      aria-describedby={ids.describedBy} className={cx(controlClass(variant, error, state, props.disabled), trailing && 'pr-10')} {...props} />
  );
  return (
    <Wrapper {...ids} label={label} hint={hint} error={error} required={required} optional={optional} className={className}>
      {trailing ? <div className="relative">{input}<span className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center">{trailing}</span></div> : input}
    </Wrapper>
  );
}

/** Password input with a show/hide toggle (44px, keyboard reachable, aria-pressed). */
export function PasswordInput({ label, hint, error, variant = 'underline', state, className, id, required, ...props }) {
  const ids = useFieldIds(id, hint, error);
  const [visible, setVisible] = useState(false);
  return (
    <Wrapper {...ids} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="relative">
        <input id={ids.fieldId} type={visible ? 'text' : 'password'} required={required} aria-invalid={error ? true : undefined}
          aria-describedby={ids.describedBy} className={cx(controlClass(variant, error, state, props.disabled), 'pr-12')} {...props} />
        <button type="button" onClick={() => setVisible((v) => !v)} aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'} title={visible ? 'Hide password' : 'Show password'}
          className={cx('absolute right-0 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-ae-sm text-ink-muted hover:text-ink', RING)}>
          {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
    </Wrapper>
  );
}

/**
 * VinInput — a VIN field with the shared rule (utils/vin.js, mirrored on the server; docs/VIN_RULES.md).
 * Upper-cases as you type and strips spaces and dashes, never holds more than 17 characters, shows a live counter
 * ("12/17") and, once the field is left with an invalid value, the agreed message. `error` (for example a duplicate
 * from the server) is shown instead. Controlled with `value` + `onValueChange(vin)`, or uncontrolled with `name` and
 * `defaultValue` inside a plain form (the form then submits the normalised value). `optional` fields may stay empty.
 */
export function VinInput({ label = 'VIN', hint, error, variant = 'underline', state, className, id, required = false, optional,
  value, defaultValue = '', onValueChange, onBlur, name, readOnly, disabled, ...props }) {
  const [own, setOwn] = useState(() => vinWhileTyping(defaultValue));
  const [touched, setTouched] = useState(false);
  const vin = value === undefined ? own : vinWhileTyping(value);
  const invalid = touched && vin.length > 0 && !isValidVin(vin);
  const missing = touched && required && vin.length === 0;
  const shown = error || (invalid || missing ? VIN_MESSAGE : undefined);
  const ids = useFieldIds(id, hint, shown);
  const counterId = `${ids.fieldId}-count`;
  const change = (event) => {
    const next = vinWhileTyping(event.target.value);
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const counter = (
    <span id={counterId} className={cx('ae-tabular text-xs', vin.length === VIN_LENGTH ? 'text-success' : 'text-ink-muted')}>
      <span className="sr-only">Characters entered: </span>{vin.length}/{VIN_LENGTH}
    </span>
  );
  return (
    <Wrapper {...ids} label={label} hint={hint} error={shown} required={required} optional={optional} aside={counter} className={className}>
      <input id={ids.fieldId} name={name} type="text" value={vin} onChange={change} onBlur={(event) => { setTouched(true); onBlur?.(event); }}
        inputMode="text" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false}
        required={required} readOnly={readOnly} disabled={disabled} aria-invalid={shown ? true : undefined}
        aria-describedby={[ids.describedBy, counterId].filter(Boolean).join(' ')}
        className={cx(controlClass(variant, shown, state, disabled), 'ae-tabular font-mono uppercase tracking-[0.12em]')} {...props} />
    </Wrapper>
  );
}

/**
 * CvvInput — the 3-digit card CVV for a payment (docs/CARD_SYSTEM.md). Digits only (numeric keypad), hidden by default
 * with a Show/Hide toggle, never autofilled or saved by the browser or password managers. `onValueChange(digits)`.
 */
export function CvvInput({ label = 'CVV', hint, error, variant = 'underline', state, className, id, required = true, value = '',
  onValueChange, ...props }) {
  const ids = useFieldIds(id, hint, error);
  const [visible, setVisible] = useState(false);
  return (
    <Wrapper {...ids} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="relative max-w-[10rem]">
        <input id={ids.fieldId} type={visible ? 'text' : 'password'} inputMode="numeric" pattern="[0-9]{3}" maxLength={3}
          autoComplete="off" autoCorrect="off" spellCheck={false} name="card-cvv-check" data-lpignore="true" data-1p-ignore="true"
          data-form-type="other" required={required} aria-invalid={error ? true : undefined} aria-describedby={ids.describedBy}
          value={value} onChange={(e) => onValueChange?.(e.target.value.replace(/\D/g, '').slice(0, 3))}
          className={cx(controlClass(variant, error, state, props.disabled), 'ae-tabular pr-12 font-mono tracking-[0.3em]')} {...props} />
        <button type="button" onClick={() => setVisible((v) => !v)} aria-pressed={visible}
          aria-label={visible ? 'Hide CVV' : 'Show CVV'} title={visible ? 'Hide CVV' : 'Show CVV'}
          className={cx('absolute right-0 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-ae-sm text-ink-muted hover:text-ink', RING)}>
          {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
    </Wrapper>
  );
}

/** Textarea. `showCount` with `maxLength` shows "n/max"; `countTrim` counts trimmed text (as the forms validate). */
export function Textarea({
  label, hint, error, variant = 'underline', state, className, id, required, optional, rows = 4, showCount = false, countTrim = false, ...props
}) {
  const ids = useFieldIds(id, hint, error);
  const counter = showCount
    ? <span className="ae-tabular text-xs text-ink-muted" aria-live="polite">{countText(props.value, props.maxLength, { trim: countTrim })}</span>
    : null;
  return (
    <Wrapper {...ids} label={label} hint={hint} error={error} required={required} optional={optional} aside={counter} className={className}>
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
          className={cx('h-5 w-5 shrink-0 cursor-pointer rounded-ae-sm border border-ink-muted accent-[var(--ae-accent)]', RING)} {...props} />
        <span>{label}</span>
      </label>
      {hint && !error && <p id={ids.hintId} className="pl-8 text-xs text-ink-muted">{hint}</p>}
      {error && <ErrorText id={ids.errorId} className="pl-8">{error}</ErrorText>}
    </div>
  );
}

/*
 * Radio group as a row of options (e.g. the hold period). Native radios: arrow keys move, Space selects, one tab stop.
 * The selected option shows a filled dot and a 2px ink border, not colour alone. options: [{ value, label, hint? }].
 */
export function RadioGroup({ label, hint, error, name, value, onChange, options = [], columns = 4, className, disabled }) {
  const auto = useId().replace(/:/g, '');
  const groupName = name || `r${auto}`;
  const hintId = hint ? `${groupName}-hint` : undefined;
  const errorId = error ? `${groupName}-error` : undefined;
  const cols = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' }[columns] || 'grid-cols-2 sm:grid-cols-4';
  return (
    <fieldset className={cx('min-w-0 space-y-2', className)} aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
      aria-invalid={error ? true : undefined} disabled={disabled}>
      {label && <legend className="ae-label mb-2 text-ink-muted">{label}</legend>}
      <div className={cx('grid gap-2', cols)}>
        {options.map((opt) => {
          const checked = String(value) === String(opt.value);
          return (
            <label key={opt.value} className={cx('relative flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-ae-sm border px-3 py-2 text-sm transition-colors',
              'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
              checked ? 'border-2 border-ink bg-ink/5 font-semibold text-ink' : 'border-ink-muted/50 text-ink hover:border-ink')}>
              <input type="radio" name={groupName} value={opt.value} checked={checked} onChange={() => onChange?.(opt.value)}
                className="peer sr-only" />
              <span aria-hidden="true" className={cx('flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2',
                checked ? 'border-accent' : 'border-ink-muted')}>
                {checked && <span className="h-2 w-2 rounded-full bg-accent" />}
              </span>
              <span>{opt.label}{opt.hint && <span className="block text-xs font-normal text-ink-muted">{opt.hint}</span>}</span>
            </label>
          );
        })}
      </div>
      {hint && !error && <p id={hintId} className="text-xs text-ink-muted">{hint}</p>}
      {error && <ErrorText id={errorId}>{error}</ErrorText>}
    </fieldset>
  );
}

/*
 * Star rating input: five native radios (arrow keys, one tab stop), each labelled "n star(s)". Selected stars are
 * filled and the value is also written out ("4 out of 5 stars"), so it never depends on colour alone.
 */
export function StarRatingInput({ label = 'Rating', value = 0, onChange, error, hint, required, className, max = 5 }) {
  const auto = useId().replace(/:/g, '');
  const [hover, setHover] = useState(0);
  const shown = hover || Number(value) || 0;
  const errorId = error ? `s${auto}-error` : undefined;
  const hintId = hint ? `s${auto}-hint` : undefined;
  return (
    <fieldset className={cx('min-w-0 space-y-1.5', className)} aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
      aria-invalid={error ? true : undefined}>
      <legend className="ae-label mb-1 text-ink-muted"><LabelText label={label} required={required} /></legend>
      <div className="flex flex-wrap items-center gap-1" onMouseLeave={() => setHover(0)}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <label key={n} className={cx('inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-ae-sm',
            'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-focus')}
            onMouseEnter={() => setHover(n)}>
            <input type="radio" name={`s${auto}`} value={n} checked={Number(value) === n} onChange={() => onChange?.(n)} className="sr-only" />
            <span className="sr-only">{n} star{n === 1 ? '' : 's'}</span>
            <Star aria-hidden="true" className={cx('h-7 w-7 transition-transform', n <= shown ? 'fill-current text-warning' : 'text-ink-muted')} />
          </label>
        ))}
        <span className="ml-2 text-sm font-medium text-ink" aria-live="polite">{ratingText(value, max)}</span>
      </div>
      {hint && !error && <p id={hintId} className="text-xs text-ink-muted">{hint}</p>}
      {error && <ErrorText id={errorId}>{error}</ErrorText>}
    </fieldset>
  );
}
