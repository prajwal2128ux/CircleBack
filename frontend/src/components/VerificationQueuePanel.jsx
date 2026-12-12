import { useEffect, useState } from 'react';
import { Check, SealCheck, X } from '@phosphor-icons/react';
import { apiRequest, resolveMediaUrl } from '../api/client';
import Avatar from './Avatar';
import VerifiedBadge from './VerifiedBadge';

export default function VerificationQueuePanel({ onUpdated }) {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async (filter = statusFilter) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/verification/requests?status=${filter}`);
      setRequests(res || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(statusFilter);
  }, [statusFilter]);

  const handleReview = async (id, status) => {
    try {
      await apiRequest(`/verification/requests/${id}/review`, {
        method: 'PUT',
        body: { status, reviewNote: notes[id] || '' },
      });
      setMsg(`Verification request marked as ${status}.`);
      load(statusFilter);
      if (onUpdated) onUpdated();
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="title-3 flex items-center gap-2">
          <SealCheck size={18} /> Alumni Verification Queue
        </h3>
        <div className="flex gap-1.5">
          {['pending', 'verified', 'rejected', 'all'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-outline'}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="alert-success">{msg}</div>}

      {loading ? (
        <div className="body-5 text-[var(--text-secondary)]">Loading verification requests...</div>
      ) : requests.length === 0 ? (
        <div className="body-5 text-[var(--text-secondary)]">No {statusFilter} verification requests.</div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div
              key={r._id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Avatar name={r.user?.name} src={r.user?.avatar} size={38} />
                  <div>
                    <div className="title-4 flex items-center gap-2">
                      <span>{r.user?.name}</span>
                      <VerifiedBadge status={r.status} />
                    </div>
                    <div className="caption-4 text-[var(--text-secondary)]">
                      {r.institution} · Batch {r.batchYear} {r.department ? `· ${r.department}` : ''}
                    </div>
                  </div>
                </div>
                {r.institutionalEmail && (
                  <span className="badge">
                    {r.institutionalEmail} ({r.emailVerified ? 'Email Verified' : 'Email Unverified'})
                  </span>
                )}
              </div>

              {(r.rollNumber || r.documentNote || r.documentUrl) && (
                <div className="body-6 text-[var(--text-secondary)] space-y-1">
                  {r.rollNumber && <div>Roll / ID: {r.rollNumber}</div>}
                  {r.documentNote && <div>Note: {r.documentNote}</div>}
                  {r.documentUrl && (
                    <a href={resolveMediaUrl(r.documentUrl)} target="_blank" rel="noreferrer" className="underline text-[var(--text-primary)]">
                      View Uploaded Proof
                    </a>
                  )}
                </div>
              )}

              {r.status === 'pending' && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <input
                    type="text"
                    placeholder="Optional review note..."
                    value={notes[r._id] || ''}
                    onChange={(e) => setNotes({ ...notes, [r._id]: e.target.value })}
                    className="flex-1 min-w-[180px]"
                  />
                  <button
                    type="button"
                    onClick={() => handleReview(r._id, 'verified')}
                    className="btn btn-primary btn-sm"
                  >
                    <Check size={14} /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReview(r._id, 'rejected')}
                    className="btn btn-outline btn-sm"
                  >
                    <X size={14} /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
