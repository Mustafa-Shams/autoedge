import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../../api/authApi";
import { useAuth } from "../../hooks/useAuth";
import { staffHome } from "../../utils/staffAccess";
import { apiError } from "../../utils/apiError";
import AuthLayout from "../../components/layout/AuthLayout";
import { Alert, PasswordInput, SlantButton } from "../../ui/kit";

export default function ChangePasswordPage() {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const { user, login, logout } = useAuth();

  async function submit(event) {
    event.preventDefault();
    setError("");
    const body = Object.fromEntries(new FormData(event.currentTarget));
    if (body.password !== body.confirm_password) {
      setError("Passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      const { access_token } = await authApi.changePassword(body);
      login(access_token, { ...user, must_change_password: false });
      navigate(staffHome(user), { replace: true });
    } catch (err) {
      setError(apiError(err, "Could not change your password."));
    } finally {
      setSaving(false);
    }
  }

  const mismatch = error === "Passwords do not match." ? error : "";

  return (
    <AuthLayout eyebrow="Staff portal" title="Change your password" intro="Choose at least eight characters with a letter and a number.">
      <form className="space-y-6" onSubmit={submit}>
        <PasswordInput id="current_password" name="current_password" label="Temporary password" autoComplete="current-password" required />
        <PasswordInput id="new_password" name="password" label="New password" autoComplete="new-password" minLength={8} required />
        <PasswordInput id="confirm_password" name="confirm_password" label="Confirm new password" autoComplete="new-password" minLength={8} required
          error={mismatch || undefined} />
        {error && !mismatch && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-wrap items-center gap-4">
          <SlantButton type="submit" loading={saving} loadingLabel="Saving…">Change password</SlantButton>
          <button type="button" onClick={() => { logout(); navigate("/login", { replace: true }); }}
            className="ae-label inline-flex min-h-[44px] items-center text-ink-muted hover:text-accent">Sign out</button>
        </div>
      </form>
    </AuthLayout>
  );
}
