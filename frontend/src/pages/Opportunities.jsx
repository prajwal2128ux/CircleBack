import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Building2, CheckCircle, Globe, Handshake, MapPin, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import VerifiedBadge from '../components/VerifiedBadge';

export default function Opportunities() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [q, setQ] = useState('');
  const [type, setType] = useState('All');
  const [referralOnly, setReferralOnly] = useState(false);
  const [tab, setTab] = useState('board');
  const [showModal, setShowModal] = useState(false);
  const [applyJob, setApplyJob] = useState(null);
  const [applyForm, setApplyForm] = useState({ note: '', resumeUrl: '' });
  const [referralJob, setReferralJob] = useState(null);
  const [referralForm, setReferralForm] = useState({ message: '', resumeUrl: '', portfolioUrl: '' });
  const [form, setForm] = useState({
    title: '',
    company: '',
    location: '',
    type: 'Full-time',
    salaryRange: '',
    description: '',
    skillsRequired: '',
    applyLink: '',
    offersReferral: true,
    companyWebsite: '',
    companySize: '',
    referralNote: '',
  });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.append('q', q);
      if (type !== 'All') params.append('type', type);
      if (referralOnly) params.append('referralOnly', 'true');
      const data = await apiRequest(`/opportunities?${params.toString()}`);
      setJobs(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [type, referralOnly]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const created = await apiRequest('/opportunities', { method: 'POST', body: form });
    setJobs([created, ...jobs]);
    setShowModal(false);
    setForm({
      title: '',
      company: '',
      location: '',
      type: 'Full-time',
      salaryRange: '',
      description: '',
      skillsRequired: '',
      applyLink: '',
      offersReferral: true,
      companyWebsite: '',
      companySize: '',
      referralNote: '',
    });
    setMsg('Opportunity posted!');
  };

  const handleApply = async (e) => {
    e.preventDefault();
    const updated = await apiRequest(`/opportunities/${applyJob._id}/apply`, {
      method: 'POST',
      body: applyForm,
    });
    setJobs(jobs.map((j) => (j._id === applyJob._id ? updated : j)));
    setApplyJob(null);
    setApplyForm({ note: '', resumeUrl: '' });
    setMsg('Application submitted!');
  };

  const handleRequestReferral = async (e) => {
    e.preventDefault();
    try {
      const updated = await apiRequest(`/opportunities/${referralJob._id}/referral`, {
        method: 'POST',
        body: referralForm,
      });
      setJobs(jobs.map((j) => (j._id === referralJob._id ? updated : j)));
      setReferralJob(null);
      setReferralForm({ message: '', resumeUrl: '', portfolioUrl: '' });
      setMsg('Referral request sent to alumni poster!');
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleUpdateReferral = async (jobId, reqId, status) => {
    try {
      const updated = await apiRequest(`/opportunities/${jobId}/referral/${reqId}`, {
        method: 'PUT',
        body: { status },
      });
      setJobs(jobs.map((j) => (j._id === jobId ? updated : j)));
      setMsg(`Referral status updated to ${status}.`);
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleDelete = async (id) => {
    await apiRequest(`/opportunities/${id}`, { method: 'DELETE' });
    setJobs(jobs.filter((j) => j._id !== id));
  };

  const myTrackedItems = jobs.flatMap((job) => {
    const items = [];
    const myApp = (job.applicants || []).find((a) => (a.user?._id || a.user) === user._id);
    if (myApp) items.push({ kind: 'Application', job, status: myApp.status || 'submitted', date: myApp.appliedAt });
    const myRef = (job.referralRequests || []).find((r) => (r.user?._id || r.user) === user._id);
    if (myRef) items.push({ kind: 'Referral', job, status: myRef.status || 'pending', date: myRef.requestedAt });
    return items;
  });

  const incomingReferrals = jobs
    .filter((j) => j.postedBy?._id === user._id && (j.referralRequests || []).length > 0)
    .flatMap((job) => (job.referralRequests || []).map((req) => ({ job, req })));

  return (
    <div className="container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Opportunity & Referral Circle</h1>
          <p className="page-subtitle">Jobs, internships, company insights, and alumni referrals</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className={`btn btn-sm ${tab === 'board' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setTab('board')}
          >
            Job Board ({jobs.length})
          </button>
          <button
            className={`btn btn-sm ${tab === 'tracking' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setTab('tracking')}
          >
            My Tracking ({myTrackedItems.length})
          </button>
          <button
            className={`btn btn-sm ${tab === 'manage' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setTab('manage')}
          >
            Referral Requests ({incomingReferrals.length})
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <Plus size={16} /> Post Opportunity
          </button>
        </div>
      </div>

      {msg && <div className="alert-success">{msg}</div>}

      {tab === 'board' && (
        <>
          <div className="card" style={{ marginBottom: 20, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <input
              className="input"
              style={{ flex: 1, minWidth: 220 }}
              placeholder="Search role, company, or skills..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select className="select" style={{ width: 160 }} value={type} onChange={(e) => setType(e.target.value)}>
              <option value="All">All Types</option>
              <option value="Full-time">Full-time</option>
              <option value="Internship">Internship</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
              <option value="Remote">Remote</option>
            </select>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={referralOnly}
                onChange={(e) => setReferralOnly(e.target.checked)}
                style={{ width: 'auto' }}
              />
              <span>Referrals Offered</span>
            </label>
            <button className="btn btn-outline" onClick={load}>Filter</button>
          </div>

          {loading ? (
            <div className="card">Loading opportunities...</div>
          ) : (
            <div className="grid-2">
              {jobs.map((job) => {
                const hasApplied = job.applicants?.some((a) => (a.user?._id || a.user) === user._id);
                const myReferral = job.referralRequests?.find((r) => (r.user?._id || r.user) === user._id);
                const isPoster = job.postedBy?._id === user._id || user.role === 'super_admin';
                return (
                  <div key={job._id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
                        <div className="flex items-center gap-2">
                          <span className="badge">{job.type}</span>
                          {job.offersReferral && (
                            <span className="badge badge-success">
                              <Handshake size={12} /> Referral Offered
                            </span>
                          )}
                        </div>
                        {isPoster && (
                          <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(job._id)}>
                            <Trash2 size={15} color="var(--danger)" />
                          </button>
                        )}
                      </div>
                      <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--navy-900)' }}>{job.title}</h3>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 13, color: 'var(--text-muted)', margin: '6px 0 10px' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Building2 size={14} /> {job.company}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={14} /> {job.location}</span>
                        {job.salaryRange && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Briefcase size={14} /> {job.salaryRange}</span>}
                        {job.companySize && <span>{job.companySize}</span>}
                        {job.companyWebsite && (
                          <a href={job.companyWebsite} target="_blank" rel="noreferrer" className="flex items-center gap-1 underline">
                            <Globe size={13} /> Website
                          </a>
                        )}
                      </div>
                      <p style={{ fontSize: 14, color: 'var(--text-main)', marginBottom: 10 }}>{job.description}</p>
                      {job.referralNote && (
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
                          Referral note: {job.referralNote}
                        </p>
                      )}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {(job.skillsRequired || []).map((s) => (
                          <span key={s} className="badge" style={{ background: 'var(--navy-50)' }}>{s}</span>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid var(--border)', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>Posted by {job.postedBy?.name}</span>
                        <VerifiedBadge status={job.postedBy?.verificationStatus} />
                        <span>• {job.applicants?.length || 0} applicants</span>
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {job.offersReferral && !isPoster && (
                          myReferral ? (
                            <span className="badge">Referral: {myReferral.status}</span>
                          ) : (
                            <button className="btn btn-outline btn-sm" onClick={() => setReferralJob(job)}>
                              <Handshake size={14} /> Request Referral
                            </button>
                          )
                        )}
                        {hasApplied ? (
                          <span className="badge badge-success"><CheckCircle size={13} /> Applied</span>
                        ) : (
                          <button className="btn btn-primary btn-sm" onClick={() => setApplyJob(job)}>
                            Apply Now
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === 'tracking' && (
        <div className="card space-y-3">
          <h2 className="title-2">My Applications & Referral Tracking</h2>
          {myTrackedItems.length === 0 ? (
            <p className="body-5 text-[var(--text-secondary)]">You have not applied or requested any referrals yet.</p>
          ) : (
            <div className="space-y-2.5">
              {myTrackedItems.map((item, idx) => (
                <div
                  key={`${item.job._id}-${item.kind}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                >
                  <div>
                    <div className="title-4">{item.job.title} · {item.job.company}</div>
                    <div className="caption-4 text-[var(--text-secondary)]">
                      {item.kind} · {item.job.location} · {new Date(item.date).toLocaleDateString()}
                    </div>
                  </div>
                  <span className="badge badge-success">{item.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'manage' && (
        <div className="card space-y-3">
          <h2 className="title-2">Incoming Referral Requests for Your Job Posts</h2>
          {incomingReferrals.length === 0 ? (
            <p className="body-5 text-[var(--text-secondary)]">No referral requests received yet.</p>
          ) : (
            <div className="space-y-3">
              {incomingReferrals.map(({ job, req }) => (
                <div
                  key={req._id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="title-4 flex items-center gap-2">
                        <Link to={`/profile/${req.user?._id}`} className="hover:underline">{req.user?.name}</Link>
                        <VerifiedBadge status={req.user?.verificationStatus} />
                        <span className="caption-4 text-[var(--text-secondary)]">
                          for {job.title} ({job.company})
                        </span>
                      </div>
                      <div className="caption-4 text-[var(--text-secondary)]">
                        {req.user?.institution} {req.user?.batchYear ? `· Batch ${req.user.batchYear}` : ''}
                      </div>
                    </div>
                    <span className="badge">{req.status}</span>
                  </div>
                  {req.message && <p className="body-6">{req.message}</p>}
                  <div className="flex flex-wrap gap-2 text-xs">
                    {req.resumeUrl && <a href={req.resumeUrl} target="_blank" rel="noreferrer" className="underline">Resume</a>}
                    {req.portfolioUrl && <a href={req.portfolioUrl} target="_blank" rel="noreferrer" className="underline">Portfolio</a>}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button className="btn btn-primary btn-sm" onClick={() => handleUpdateReferral(job._id, req._id, 'accepted')}>Accept</button>
                    <button className="btn btn-outline btn-sm" onClick={() => handleUpdateReferral(job._id, req._id, 'interviewing')}>Interviewing</button>
                    <button className="btn btn-outline btn-sm" onClick={() => handleUpdateReferral(job._id, req._id, 'hired')}>Hired</button>
                    <button className="btn btn-outline btn-sm" onClick={() => handleUpdateReferral(job._id, req._id, 'declined')}>Decline</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 14 }}>Post Job / Referral Opportunity</h2>
            <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12 }}>
              <input className="input" required placeholder="Job Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <div className="grid-2">
                <input className="input" required placeholder="Company *" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
                <input className="input" required placeholder="Location *" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </div>
              <div className="grid-2">
                <input className="input" placeholder="Company Website (https://...)" value={form.companyWebsite} onChange={(e) => setForm({ ...form, companyWebsite: e.target.value })} />
                <input className="input" placeholder="Company Size (e.g. 500-1000)" value={form.companySize} onChange={(e) => setForm({ ...form, companySize: e.target.value })} />
              </div>
              <div className="grid-2">
                <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="Full-time">Full-time</option>
                  <option value="Internship">Internship</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Remote">Remote</option>
                </select>
                <input className="input" placeholder="Salary / Stipend" value={form.salaryRange} onChange={(e) => setForm({ ...form, salaryRange: e.target.value })} />
              </div>
              <input className="input" placeholder="Skills (comma separated)" value={form.skillsRequired} onChange={(e) => setForm({ ...form, skillsRequired: e.target.value })} />
              <textarea className="textarea" rows={3} required placeholder="Job description & referral instructions *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.offersReferral}
                  onChange={(e) => setForm({ ...form, offersReferral: e.target.checked })}
                  style={{ width: 'auto' }}
                />
                <span>I can offer alumni referrals for this opening</span>
              </label>
              {form.offersReferral && (
                <input className="input" placeholder="Referral note (e.g. Share resume + GitHub)" value={form.referralNote} onChange={(e) => setForm({ ...form, referralNote: e.target.value })} />
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Post</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {applyJob && (
        <div className="modal-backdrop" onClick={() => setApplyJob(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 10 }}>
              Apply to {applyJob.title} at {applyJob.company}
            </h2>
            <form onSubmit={handleApply} style={{ display: 'grid', gap: 12 }}>
              <div>
                <label className="label">Note to {applyJob.postedBy?.name}</label>
                <textarea className="textarea" rows={3} required placeholder="Introduce yourself and your batch..." value={applyForm.note} onChange={(e) => setApplyForm({ ...applyForm, note: e.target.value })} />
              </div>
              <div>
                <label className="label">Resume / Portfolio Link</label>
                <input className="input" placeholder="https://..." value={applyForm.resumeUrl} onChange={(e) => setApplyForm({ ...applyForm, resumeUrl: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setApplyJob(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Application</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {referralJob && (
        <div className="modal-backdrop" onClick={() => setReferralJob(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 10 }}>
              Request Referral for {referralJob.title} at {referralJob.company}
            </h2>
            <form onSubmit={handleRequestReferral} style={{ display: 'grid', gap: 12 }}>
              <div>
                <label className="label">Why are you a strong fit? *</label>
                <textarea className="textarea" rows={3} required placeholder="Share your experience, batch, and relevant projects..." value={referralForm.message} onChange={(e) => setReferralForm({ ...referralForm, message: e.target.value })} />
              </div>
              <div>
                <label className="label">Resume Link</label>
                <input className="input" placeholder="https://..." value={referralForm.resumeUrl} onChange={(e) => setReferralForm({ ...referralForm, resumeUrl: e.target.value })} />
              </div>
              <div>
                <label className="label">Portfolio / LinkedIn Link</label>
                <input className="input" placeholder="https://..." value={referralForm.portfolioUrl} onChange={(e) => setReferralForm({ ...referralForm, portfolioUrl: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setReferralJob(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Send Referral Request</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
