import { useState } from 'react';
import { FloppyDisk, Lock, Shield } from '@phosphor-icons/react';
import { User } from '@phosphor-icons/react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { user, setUser } = useAuth();
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    headline: user?.headline || '',
    location: user?.location || '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const saveAccount = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const updated = await apiRequest('/auth/profile', {
        method: 'PUT',
        body: profileForm,
      });
      setUser(updated);
      setMsg('Account settings saved.');
    } catch (e) {
      setErr(e.message);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await apiRequest('/auth/password', { method: 'PUT', body: pwForm });
      setPwForm({ currentPassword: '', newPassword: '' });
      setMsg('Password updated.');
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div className="container max-w-3xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">Account settings</h1>
          <p className="page-subtitle">Manage your profile basics, security, and role details</p>
        </div>
      </div>

      {msg && <div className="alert-success">{msg}</div>}
      {err && <div className="alert-error">{err}</div>}

      <div className="space-y-4">
        <form onSubmit={saveAccount} className="card space-y-4">
          <h2 className="title-2 text-[var(--text-primary)] flex items-center gap-2">
            <User size={18} /> Account basics
          </h2>
          <div>
            <label className="label">Full name</label>
            <input
              className="input"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Headline</label>
            <input
              className="input"
              value={profileForm.headline}
              onChange={(e) => setProfileForm({ ...profileForm, headline: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Location</label>
            <input
              className="input"
              value={profileForm.location}
              onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
            />
          </div>
          <button className="btn btn-primary btn-sm" type="submit">
            <FloppyDisk size={15} /> Save changes
          </button>
        </form>

        <form onSubmit={changePassword} className="card space-y-4">
          <h2 className="title-2 text-[var(--text-primary)] flex items-center gap-2">
            <Lock size={18} /> Security and password
          </h2>
          <div className="grid-2">
            <div>
              <label className="label">Current password</label>
              <input
                className="input"
                type="password"
                required
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              />
            </div>
            <div>
              <label className="label">New password (min 6 chars)</label>
              <input
                className="input"
                type="password"
                required
                minLength={6}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              />
            </div>
          </div>
          <button className="btn btn-outline btn-sm" type="submit">
            Update password
          </button>
        </form>

        <div className="card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield size={20} className="text-[var(--text-secondary)]" />
            <div>
              <div className="title-4 text-[var(--text-primary)]">Account role and status</div>
              <div className="caption-2 text-[var(--text-secondary)]">Email: {user?.email}</div>
            </div>
          </div>
          <span className="badge">{user?.role}</span>
        </div>
      </div>
    </div>
  );
}
