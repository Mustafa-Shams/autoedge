/** PinHint — shown wherever a payment asks for the demo card PIN (the customer's login password). */
import { Link } from 'react-router-dom';

export default function PinHint({ className = '' }) {
  return (
    <p className={`mt-2 text-xs text-ink-muted ${className}`}>
      Your card PIN is your AutoEdge login password.{' '}
      <Link to="/account/bank#card" className="ae-link font-semibold">See your card and PIN help</Link>
    </p>
  );
}
