/**
 * ResetPasswordPage (F1). Opened from the emailed link /reset-password?token=…[&mode=setup].
 * - The token is read once and removed from the address bar (history.replaceState), so it is not kept in the
 *   history, a bookmark or a screenshot; while this page is open the document sends no referrer.
 * - Same password rules as sign up; both fields have show/hide.
 * - Unknown, used, replaced and expired links get one message with a way to ask for a new link.
 * - After success the customer is not signed in: they sign in with the new password.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../../components/auth/AuthLayout';
import PasswordRules from '../../components/auth/PasswordRules';
import { resetPassword } from '../../api/storeApi';
import { passwordsMatch, validatePassword } from '../../utils/validators';
import { Alert, PasswordInput, SlantButton } from '../../ui/kit';

const INVALID = 'This link is invalid or has expired';

// Read before the first render; the effect below then removes it from the address bar.
function readLink() {
  const params = new URLSearchParams(window.location.search);
  return { token: params.get('token') || '', setup: params.get('mode') === 'setup' };
}

function useNoReferrer() {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'referrer';
    meta.content = 'no-referrer';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
}

export default function ResetPasswordPage() {
  const [{ token, setup }] = useState(readLink);
  const [form, setForm] = useState({ new_password: '', confirm_password: '' });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState(token ? 'form' : 'invalid');  // form | invalid | done
  const [submitting, setSubmitting] = useState(false);
  useNoReferrer();

  useEffect(() => {
    if (window.location.search) {
      window.history.replaceState(window.history.state, '', window.location.pathname + (setup ? '?mode=setup' : ''));
    }
  }, [setup]);

  const change = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined, form: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    const check = validatePassword(form.new_password);
    if (!check.valid) next.new_password = check.errors[0];
    if (!passwordsMatch(form.new_password, form.confirm_password)) next.confirm_password = 'Passwords do not match';
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(next.new_password ? 'reset-password' : 'reset-confirm')?.focus();
      return;
    }
    try {
      setSubmitting(true);
      await resetPassword({ token, ...form });
      setState('done');
    } catch (err) {
      if (err.response?.status === 400) {
        setState('invalid');
      } else {
        const detail = err.response?.data?.detail;
        const message = Array.isArray(detail) ? detail[0]?.msg?.replace(/^Value error, /, '') : null;
        setErrors({ form: message || 'Something went wrong. Please try again.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const title = setup ? 'Set your password' : 'Choose a new password';

  if (state === 'invalid') {
    return (
      <AuthLayout eyebrow="Customer account" title={title} aside="Reset links work once and expire after a while.">
        <div className="space-y-6">
          <Alert tone="error" role="alert" title={INVALID}>
            Links work only once and expire. Ask for a new link and use the newest email.
          </Alert>
          <SlantButton as={Link} to="/forgot-password">Get a new link</SlantButton>
        </div>
      </AuthLayout>
    );
  }

  if (state === 'done') {
    return (
      <AuthLayout eyebrow="Customer account" title={setup ? 'Password set' : 'Password changed'}
        aside="You were signed out on every device.">
        <div className="space-y-6">
          <Alert tone="success" role="status" title="All done">
            Your password has been {setup ? 'set' : 'changed'}. Sign in with your new password.
          </Alert>
          <SlantButton as={Link} to="/login">Sign in</SlantButton>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout eyebrow="Customer account" title={title}
      intro={setup ? 'Choose the password for your new AutoEdge account.' : 'Choose a new password for your AutoEdge account.'}
      aside="Your new password signs you out on every other device.">
      <form onSubmit={submit} className="space-y-6" noValidate>
        {errors.form && <Alert tone="error">{errors.form}</Alert>}
        <div>
          <PasswordInput id="reset-password" name="new_password" label="New password" value={form.new_password} required
            autoComplete="new-password" error={errors.new_password} onChange={change} />
          <PasswordRules password={form.new_password} />
        </div>
        <PasswordInput id="reset-confirm" name="confirm_password" label="Confirm new password" value={form.confirm_password}
          required autoComplete="new-password" error={errors.confirm_password} onChange={change} />
        <SlantButton type="submit" loading={submitting} loadingLabel="Saving…" disabled={submitting}>
          {setup ? 'Set password' : 'Change password'}
        </SlantButton>
      </form>
    </AuthLayout>
  );
}
