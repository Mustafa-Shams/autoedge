/**
 * ProfilePage — edit name/phone/address, change password.
 * Spec 10.3 — email is read-only.
 */
import { useState, useEffect } from 'react';
import useAuth from '../../hooks/useAuth';
import { getCustomer, setAuth } from '../../store/authStore';
import { getProfile, updateProfile, changePassword } from '../../api/storeApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import BackButton from '../../components/common/BackButton';
import { Alert, Input, PasswordInput, SlantButton, Textarea } from '../../ui/kit';

export default function ProfilePage() {
  const { customer } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Profile form
  const [form, setForm] = useState({ full_name: '', phone: '', address: '' });
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '', field: '' });
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await getProfile();
        setProfile(res.data);
        setForm({
          full_name: res.data.full_name || '',
          phone: res.data.phone || '',
          address: res.data.address || '',
        });
      } catch {
        setProfileMsg({ type: 'error', text: 'Failed to load profile' });
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleProfileChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setProfileMsg({ type: '', text: '' });
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      const res = await updateProfile({
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim() || null,
      });
      setProfile(res.data);
      setProfileMsg({ type: 'success', text: 'Profile updated successfully' });
    } catch (err) {
      const detail = err.response?.data?.detail;
      setProfileMsg({ type: 'error', text: typeof detail === 'string' ? detail : 'Failed to update profile' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePwChange = (e) => {
    setPwForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setPwMsg({ type: '', text: '' });
  };

  const handlePwSubmit = async (e) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm_password) {
      setPwMsg({ type: 'error', text: 'New passwords do not match', field: 'confirm_password' });
      return;
    }
    try {
      setSavingPw(true);
      const res = await changePassword(pwForm);
      // F1: changing the password signs out every other session; keep this one with the fresh token.
      if (res.data?.access_token) setAuth(res.data.access_token, getCustomer());
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
      setPwMsg({ type: 'success', text: 'Password changed successfully' });
    } catch (err) {
      const detail = err.response?.data?.detail;
      // 401 = wrong current password (a password check: the customer stays signed in, see api/sessionExpiry.js).
      const field = err.response?.status === 401 ? 'current_password' : '';
      setPwMsg({ type: 'error', text: typeof detail === 'string' ? detail : 'Failed to change password', field });
    } finally {
      setSavingPw(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading profile…" />;

  const pwFieldError = (name) => (pwMsg.type === 'error' && pwMsg.field === name ? pwMsg.text : undefined);

  return (
    <div className="space-y-8">
      <div>
        <BackButton fallback="/account" label="Back to Account" className="mb-4" />
        <p className="ae-label text-ink-muted">My account</p>
        <h1 className="mt-2">Profile</h1>
      </div>

      {/* Profile form */}
      <section aria-labelledby="personal-title" className="rounded-ae border border-line p-6 sm:p-8">
        <h2 id="personal-title" className="ae-display text-2xl uppercase">Personal information</h2>
        {profileMsg.text && <Alert tone={profileMsg.type === 'success' ? 'success' : 'error'} className="mt-5">{profileMsg.text}</Alert>}
        <form onSubmit={handleProfileSubmit} className="mt-6 grid gap-6 sm:grid-cols-2">
          <Input id="email" type="email" label="Email (read-only)" value={profile?.email || ''} disabled className="sm:col-span-2" />
          <Input id="full_name" name="full_name" label="Full name" value={form.full_name} onChange={handleProfileChange} autoComplete="name" />
          <Input id="phone" name="phone" type="tel" label="Phone" value={form.phone} onChange={handleProfileChange} autoComplete="tel" />
          <Textarea id="address" name="address" label="Address" optional rows={3} value={form.address} onChange={handleProfileChange}
            placeholder="Enter your address (optional)" className="sm:col-span-2" />
          <div className="sm:col-span-2">
            <SlantButton type="submit" loading={savingProfile} loadingLabel="Saving…">Save Changes</SlantButton>
          </div>
        </form>
      </section>

      {/* Change password */}
      <section aria-labelledby="password-title" className="rounded-ae border border-line p-6 sm:p-8">
        <h2 id="password-title" className="ae-display text-2xl uppercase">Change password</h2>
        {pwMsg.text && !pwMsg.field && <Alert tone={pwMsg.type === 'success' ? 'success' : 'error'} className="mt-5">{pwMsg.text}</Alert>}
        <form onSubmit={handlePwSubmit} className="mt-6 grid gap-6 sm:grid-cols-2">
          <PasswordInput id="current_password" name="current_password" label="Current password" value={pwForm.current_password}
            onChange={handlePwChange} required autoComplete="current-password" error={pwFieldError('current_password')} className="sm:col-span-2" />
          <PasswordInput id="new_password" name="new_password" label="New password" value={pwForm.new_password}
            onChange={handlePwChange} placeholder="At least 8 characters" required autoComplete="new-password" />
          <PasswordInput id="confirm_password" name="confirm_password" label="Confirm new password" value={pwForm.confirm_password}
            onChange={handlePwChange} required autoComplete="new-password" error={pwFieldError('confirm_password')} />
          <div className="sm:col-span-2">
            <SlantButton type="submit" loading={savingPw} loadingLabel="Changing…">Change Password</SlantButton>
          </div>
        </form>
      </section>
    </div>
  );
}
