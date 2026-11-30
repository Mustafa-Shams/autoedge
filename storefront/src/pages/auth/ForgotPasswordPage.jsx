/**
 * ForgotPasswordPage (F1). Asks for the account email and always shows the same message, whether or not an account
 * exists (the backend answers the same way). "Can't access your email?" shows the showroom phone and hours: staff
 * check the customer's identity, correct the email if needed and send a reset link from the staff portal.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../../components/auth/AuthLayout';
import { forgotPassword } from '../../api/storeApi';
import { SHOWROOM } from '../../config/showroom';
import { isValidEmail } from '../../utils/validators';
import { Alert, Icons, Input, SlantButton } from '../../ui/kit';

const SENT_TEXT = 'If an account exists for this email, we sent a link. It works for 60 minutes.';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showContact, setShowContact] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!isValidEmail(value)) {
      setError('Enter the email address you use to sign in.');
      return;
    }
    try {
      setSubmitting(true);
      await forgotPassword(value);
      setSent(true);
    } catch {
      setError('Something went wrong. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout eyebrow="Customer account" title="Forgot password"
      intro={<>Remembered it? <Link to="/login" className="ae-link font-semibold">Log in</Link></>}
      aside="We will email you a link to choose a new password.">
      {sent ? (
        <div className="space-y-6">
          <Alert tone="success" role="status" title="Check your email">{SENT_TEXT}</Alert>
          <p className="text-sm text-ink-muted">Did not get it? Check your spam folder, or ask for a new link in a few minutes.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <SlantButton as={Link} to="/login">Back to log in</SlantButton>
            <button type="button" onClick={() => { setSent(false); setError(''); }}
              className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold">Send another link</button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <p className="text-ink-muted">Enter the email address of your AutoEdge account and we will send you a link to choose a new password.</p>
          <Input id="forgot-email" type="email" label="Email" value={email} required autoComplete="email"
            placeholder="you@example.com" error={error || undefined}
            onChange={(e) => { setEmail(e.target.value); setError(''); }} />
          <SlantButton type="submit" loading={submitting} loadingLabel="Sending…">Send reset link</SlantButton>
        </form>
      )}

      <div className="mt-10 border-t border-line pt-6">
        <button type="button" aria-expanded={showContact} aria-controls="forgot-contact"
          onClick={() => setShowContact((v) => !v)}
          className="ae-link inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold">
          <Icons.Info className="h-4 w-4" />Can&apos;t access your email? Contact us
        </button>
        {showContact && (
          <div id="forgot-contact" className="mt-3 rounded-ae border border-line bg-surface p-5 text-sm">
            <p className="text-ink">Call or visit the showroom. We will check it is you, update your email address if needed and send you a new link.</p>
            <div className="mt-4 space-y-3">
              <div className="flex items-start gap-3">
                <Icons.Phone aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <dl><dt className="ae-label text-ink-muted">Phone</dt><dd className="mt-0.5 text-ink">{SHOWROOM.phone}</dd></dl>
              </div>
              <div className="flex items-start gap-3">
                <Icons.Clock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <dl><dt className="ae-label text-ink-muted">Opening hours</dt><dd className="mt-0.5 text-ink">{SHOWROOM.hours}</dd></dl>
              </div>
            </div>
            <p className="mt-4 text-ink-muted">For your security, showroom staff never ask for or set your password.</p>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
