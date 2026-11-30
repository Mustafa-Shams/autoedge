/**
 * LoginPage — spec 11.4:
 * - Email + password (trimmed on submit), generic error, ?next= redirect after login
 * Phase 6: AuthLayout split layout and kit fields. Same validation, messages, login call and redirect.
 */
import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import AuthLayout from '../../components/auth/AuthLayout';
import { Alert, Input, PasswordInput, SlantButton } from '../../ui/kit';
import { SESSION_EXPIRED_TEXT, safeNext } from '../../utils/loginReturn';

const DEMO_ACCOUNTS = ['demo1@example.com', 'demo2@example.com', 'demo3@example.com'];

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, loggedIn } = useAuth();
  const nextUrl = safeNext(searchParams.get('next'), '/account');
  const expired = searchParams.get('expired') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (loggedIn) navigate(nextUrl, { replace: true });
  }, [loggedIn, navigate, nextUrl]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      setError('Please enter your email and password');
      return;
    }

    try {
      setSubmitting(true);
      await login(trimmedEmail, trimmedPassword);
      navigate(nextUrl, { replace: true });
    } catch {
      // Generic error per spec — don't reveal if email exists
      setError('Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  const signupHref = `/signup${nextUrl !== '/account' ? `?next=${encodeURIComponent(nextUrl)}` : ''}`;

  return (
    <AuthLayout eyebrow="Customer account" title="Welcome back"
      intro={<>Don&apos;t have an account? <Link to={signupHref} className="ae-link font-semibold">Sign up</Link></>}
      aside="Reserve cars, book test drives and services, and follow every deal in one place.">
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {expired && !error && <Alert tone="info" role="status">{SESSION_EXPIRED_TEXT}</Alert>}
        {error && <Alert tone="error">{error}</Alert>}
        <Input id="login-email" type="email" label="Email" value={email} required autoComplete="email"
          placeholder="you@example.com" onChange={(e) => { setEmail(e.target.value); setError(''); }} />
        <div>
          <PasswordInput id="login-password" name="password" label="Password" value={password} required
            autoComplete="current-password" placeholder="Your password"
            onChange={(e) => { setPassword(e.target.value); setError(''); }} />
          {/* F1: forgot password */}
          <Link to="/forgot-password" className="ae-link mt-1 inline-flex min-h-[44px] items-center text-sm font-semibold">Forgot password?</Link>
        </div>
        <SlantButton type="submit" loading={submitting} loadingLabel="Logging in…">Log In</SlantButton>
      </form>

      {/* Demo credentials */}
      <Alert tone="info" title="Demo accounts" className="mt-8">
        <ul className="space-y-1">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account}><code className="rounded-ae-sm bg-ink/5 px-1">{account}</code> / <code className="rounded-ae-sm bg-ink/5 px-1">Demo@1234</code></li>
          ))}
        </ul>
      </Alert>
    </AuthLayout>
  );
}
