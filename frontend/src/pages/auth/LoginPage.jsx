import { useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";
import { staffHome } from "../../utils/staffAccess";
import { SESSION_EXPIRED_TEXT, safeNext } from "../../utils/loginReturn";
import { authStore } from "../../store/authStore";
import AuthLayout from "../../components/layout/AuthLayout";
import { Alert, Input, PasswordInput, SlantButton } from "../../ui/kit";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const expired = params.get("expired") === "1";
  // Where to return after signing in: ?next= (expired session) or the page ProtectedRoute sent us from.
  const from = location.state?.from;
  const returnTo = params.get("next") || (from ? from.pathname + (from.search || "") : null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    // Trim whitespace so pasted values with leading/trailing spaces don't fail
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();
    try {
      // FastAPI OAuth2 form expects form-data
      const form = new URLSearchParams();
      form.append("username", trimmedEmail);
      form.append("password", trimmedPassword);

      const res = await axiosInstance.post("/api/v1/auth/login", form, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      const { access_token, role } = res.data;

      // Get user profile
      const meRes = await axiosInstance.get("/api/v1/auth/me", {
        headers: { Authorization: `Bearer ${access_token}` },
      });

      authStore.login(access_token, { ...meRes.data, role });

      navigate(meRes.data.must_change_password ? "/change-password" : safeNext(returnTo, staffHome(meRes.data)), { replace: true });
    } catch (err) {
      // Always show a clear, user-friendly message — never leak server internals
      const status = err.response?.status;
      if (status === 401 || status === 400) {
        setError("Invalid email or password. Please try again.");
      } else if (status >= 500) {
        setError("Server error. Please try again later.");
      } else {
        setError("Invalid email or password. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  // Wrong credentials are shown on the password field; other failures (server) in an Alert.
  const credentialError = error === "Invalid email or password. Please try again." ? error : "";

  return (
    <AuthLayout eyebrow="Staff portal" title="Sign in" intro="Enter your credentials to continue."
      footer="Contact your manager to get an account.">
      <form onSubmit={handleSubmit} className="space-y-6" noValidate={false}>
        {expired && !error && <Alert tone="info" role="status">{SESSION_EXPIRED_TEXT}</Alert>}
        <Input id="staff-email" type="email" label="Email address" required autoComplete="username"
          value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@autoedge.com" />
        <PasswordInput id="staff-password" label="Password" required autoComplete="current-password"
          value={password} onChange={(e) => { setPassword(e.target.value); if (credentialError) setError(""); }}
          error={credentialError || undefined} />
        {error && !credentialError && <Alert tone="error">{error}</Alert>}
        <SlantButton type="submit" loading={loading} loadingLabel="Signing in..." className="w-full justify-center sm:w-auto">Sign In</SlantButton>
      </form>
    </AuthLayout>
  );
}
