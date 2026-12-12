import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EnvelopeSimple, SealCheck, ShieldCheck } from '@phosphor-icons/react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import VerifiedBadge from '../components/VerifiedBadge';

export default function Verification() {
  const { user, refreshUser } = useAuth();
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    institution: user?.institution || '',
    batchYear: user?.batchYear || '',
    department: user?.department || '',
    rollNumber: '',
    institutionalEmail: '',
    documentNote: '',
  });
  const [docFile, setDocFile] = useState(null);
  const [emailCode, setEmailCode] = useState('');

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/verification/me');
      setInfo(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setToast('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (docFile) fd.append('document', docFile);

      const res = await apiRequest('/verification/submit', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      setToast(res.message || 'Verification submitted.');
      await refreshUser();
      loadStatus();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    setError('');
    setToast('');
    try {
      const res = await apiRequest('/verification/verify-email', {
        method: 'POST',
        body: { code: emailCode },
      });
      setToast(res.message);
      setEmailCode('');
      await refreshUser();
      loadStatus();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="container">Loading verification status...</div>;

  const status = info?.verificationStatus || 'unverified';
  const req = info?.latestRequest;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <span className="badge mb-2">Trust & Identity</span>
          <h1 className="page-title flex items-center gap-2">
            <SealCheck size={26} /> Alumni Verification
          </h1>
          <p className="page-subtitle">
            Verify your alumni credentials and institutional email to earn a Verified Badge across CircleBack
          </p>
        </div>
        <div className="flex items-center gap-2">
          <VerifiedBadge status={status} showUnverified size="lg" />
          {(user?.role === 'community_admin' || user?.role === 'super_admin') && (
            <Link to="/super-admin" className="btn btn-outline btn-sm">
              <ShieldCheck size={15} /> Review Queue
            </Link>
          )}
        </div>
      </div>

      {toast && <div className="alert-success">{toast}</div>}
      {error && <div className="alert-error">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card space-y-4">
          <h2 className="title-2">Current Verification Status</h2>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="caption-3 text-[var(--text-secondary)]">Profile Status</span>
              <VerifiedBadge status={status} showUnverified size="lg" />
            </div>
            <div className="flex items-center justify-between">
              <span className="caption-3 text-[var(--text-secondary)]">Institutional Email</span>
              <span className="body-6">
                {info?.institutionalEmail || 'Not provided'}{' '}
                {info?.institutionalEmail && (
                  <span className="badge ml-1">
                    {info.institutionalEmailVerified ? 'Email Verified' : 'Unverified'}
                  </span>
                )}
              </span>
            </div>
            {req?.reviewNote && (
              <div className="pt-2 border-t border-[var(--border-subtle)] body-6">
                <strong>Admin Review Note:</strong> {req.reviewNote}
              </div>
            )}
          </div>

          {req?.institutionalEmail && !req?.emailVerified && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <h3 className="title-4 flex items-center gap-2">
                <EnvelopeSimple size={16} /> Verify Institutional Email ({req.institutionalEmail})
              </h3>
              {req.demoCode && (
                <div className="caption-4 text-[var(--text-secondary)]">
                  Verification code (dev preview): <strong className="text-[var(--text-primary)]">{req.demoCode}</strong>
                </div>
              )}
              <form onSubmit={handleVerifyEmail} className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Enter 6-digit code"
                  value={emailCode}
                  onChange={(e) => setEmailCode(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm shrink-0">
                  Verify Email
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="card space-y-4">
          <h2 className="title-2">
            {status === 'verified' ? 'Update Verification Details' : 'Submit Alumni Details for Verification'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="label">Institution / University *</label>
                <input
                  type="text"
                  required
                  className="input w-full"
                  value={form.institution}
                  onChange={(e) => setForm({ ...form, institution: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Batch / Graduation Year *</label>
                <input
                  type="text"
                  required
                  className="input w-full"
                  value={form.batchYear}
                  onChange={(e) => setForm({ ...form, batchYear: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="label">Department</label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Student / Roll Number</label>
                <input
                  type="text"
                  className="input w-full"
                  placeholder="e.g. 2018CS042"
                  value={form.rollNumber}
                  onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="label">Institutional Email (.edu / college domain)</label>
              <input
                type="email"
                className="input w-full"
                placeholder="you@alumni.university.edu"
                value={form.institutionalEmail}
                onChange={(e) => setForm({ ...form, institutionalEmail: e.target.value })}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="label">Upload ID Card / Degree Proof (optional image)</label>
              <input
                type="file"
                accept="image/*"
                className="input w-full"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="label">Additional Note for Admin</label>
              <textarea
                rows={2}
                className="textarea w-full"
                placeholder="Any details to help admins verify your graduation record..."
                value={form.documentNote}
                onChange={(e) => setForm({ ...form, documentNote: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary">
              Submit for Verification
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
