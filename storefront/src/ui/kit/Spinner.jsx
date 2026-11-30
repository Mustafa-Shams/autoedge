// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/** Small inline loading spinner; inherits text colour. */
export default function Spinner({ label }) {
  return label
    ? <span role="status" className="inline-flex items-center gap-2"><span className="ae-spinner" aria-hidden="true" />{label}</span>
    : <span className="ae-spinner" aria-hidden="true" />;
}
