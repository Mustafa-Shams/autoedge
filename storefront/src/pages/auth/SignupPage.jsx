/**
 * SignupPage — full spec 7.1 and 11.4:
 * - Full name, phone, email (live availability check, debounced),
 *   password + confirm password (both with the eye toggle)
 * - Trim values on submit, inline validation messages
 * Phase 6: AuthLayout split layout and kit fields; the password rules are listed and tick off as they are met
 * (same rules and messages as utils/validators). Same validation, API calls and redirect.
 */
import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import useDebounce from '../../hooks/useDebounce';
import { checkEmail } from '../../api/storeApi';
import { isValidEmail, isValidPhone, isValidName, validatePassword, passwordsMatch } from '../../utils/validators';
import AuthLayout from '../../components/auth/AuthLayout';
import { Alert, Icons, Input, PasswordInput, SlantButton, Spinner, cx } from '../../ui/kit';

// The rules validatePassword checks, in its order (its messages are the rule names).
const PASSWORD_RULES = ['At least 8 characters', 'At least one uppercase letter', 'At least one lowercase letter',
  'At least one digit', 'At least one special character'];

function PasswordRules({ password }) {
  const result = validatePassword(password);
  return (
    <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2" aria-label="Password rules">
      {PASSWORD_RULES.map((rule) => {
        const met = Boolean(password) && !result.errors.includes(rule);
        return (
          <li key={rule} className={cx('flex items-center gap-2', met ? 'text-success' : 'text-ink-muted')}>
            {met ? <Icons.Check className="h-4 w-4 shrink-0" /> : <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />}
            <span>{rule}<span className="sr-only">{met ? ' (met)' : ' (not met yet)'}</span></span>
          </li>
        );
      })}
    </ul>
  );
}

export default function SignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register, loggedIn } = useAuth();
  const nextUrl = searchParams.get('next') || '/account';

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  });
  const [errors, setErrors] = useState({});
  const [emailStatus, setEmailStatus] = useState(null); // null | 'checking' | 'available' | 'taken'
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const debouncedEmail = useDebounce(form.email, 500);

  // Redirect if already logged in
  useEffect(() => {
    if (loggedIn) navigate(nextUrl, { replace: true });
  }, [loggedIn, navigate, nextUrl]);

  // Live email check (debounced)
  useEffect(() => {
    if (!debouncedEmail || !isValidEmail(debouncedEmail)) {
      setEmailStatus(null);
      return;
    }

    let cancelled = false;
    setEmailStatus('checking');

    checkEmail(debouncedEmail)
      .then((res) => {
        if (!cancelled) {
          setEmailStatus(res.data.available ? 'available' : 'taken');
        }
      })
      .catch(() => {
        if (!cancelled) setEmailStatus(null);
      });

    return () => { cancelled = true; };
  }, [debouncedEmail]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear field error on change
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    setSubmitError('');
  };

  const validate = () => {
    const errs = {};

    if (!isValidName(form.full_name)) errs.full_name = 'Enter your full name (at least 2 characters)';
    if (!isValidEmail(form.email)) errs.email = 'Enter a valid email address';
    else if (emailStatus === 'taken') errs.email = 'This email is already registered';
    if (!isValidPhone(form.phone)) errs.phone = 'Enter a valid phone number (10-11 digits)';

    const pwResult = validatePassword(form.password);
    if (!pwResult.valid) errs.password = pwResult.errors[0];

    if (!passwordsMatch(form.password, form.confirm_password)) {
      errs.confirm_password = 'Passwords do not match';
    }

    setErrors(errs);
    const first = ['full_name', 'phone', 'email', 'password', 'confirm_password'].find((k) => errs[k]);
    if (first) setTimeout(() => document.getElementById(first)?.focus(), 0);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!validate()) return;

    try {
      setSubmitting(true);
      // Trim on submit per spec
      await register({
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password.trim(),
        confirm_password: form.confirm_password.trim(),
      });
      navigate(nextUrl, { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        setSubmitError(detail);
      } else if (Array.isArray(detail)) {
        setSubmitError(detail.map((d) => d.msg || d).join('; '));
      } else {
        setSubmitError('Registration failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const loginHref = `/login${nextUrl !== '/account' ? `?next=${encodeURIComponent(nextUrl)}` : ''}`;
  const emailError = emailStatus === 'taken' ? 'This email is already registered' : errors.email;
  const emailIcon = emailStatus === 'checking' ? <span className="px-2" role="status" aria-label="Checking email"><Spinner /></span>
    : emailStatus === 'available' ? <Icons.Check className="mx-2 h-5 w-5 text-success" aria-hidden="true" />
      : emailStatus === 'taken' ? <Icons.Alert className="mx-2 h-5 w-5 text-danger" aria-hidden="true" /> : null;

  return (
    <AuthLayout eyebrow="Customer account" title="Create account"
      intro={<>Already have an account? <Link to={loginHref} className="ae-link font-semibold">Log in</Link></>}
      aside="Create a free demo account: every account comes with a demo wallet, so no real money is ever used.">
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {submitError && <Alert tone="error">{submitError}</Alert>}

        <Input id="full_name" name="full_name" label="Full name" required value={form.full_name} onChange={handleChange}
          placeholder="John Doe" autoComplete="name" error={errors.full_name} />

        <Input id="phone" name="phone" type="tel" label="Phone" required value={form.phone} onChange={handleChange}
          placeholder="(555) 123-4567" autoComplete="tel" error={errors.phone} />

        <div>
          <Input id="email" name="email" type="email" label="Email" required value={form.email} onChange={handleChange}
            placeholder="you@example.com" autoComplete="email" error={emailError} trailing={emailIcon} />
          {emailStatus === 'available' && (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-success" role="status">
              <Icons.Check className="h-4 w-4" />Email is available
            </p>
          )}
        </div>

        <div>
          <PasswordInput id="password" name="password" label="Password" required value={form.password} onChange={handleChange}
            placeholder="At least 8 characters" autoComplete="new-password" error={errors.password} />
          <PasswordRules password={form.password} />
        </div>

        <PasswordInput id="confirm_password" name="confirm_password" label="Confirm password" required
          value={form.confirm_password} onChange={handleChange} placeholder="Re-enter your password"
          autoComplete="new-password" error={errors.confirm_password} />

        <SlantButton type="submit" loading={submitting} loadingLabel="Creating account…" disabled={submitting || emailStatus === 'taken'}>
          Create Account
        </SlantButton>
      </form>

      {/* Demo note */}
      <Alert tone="info" className="mt-8">Demo project — you can also log in with demo1@example.com / Demo@1234</Alert>
    </AuthLayout>
  );
}
