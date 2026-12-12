import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChalkboardTeacher,
  Check,
  MagnifyingGlass,
  PaperPlaneTilt,
  X,
} from '@phosphor-icons/react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import VerifiedBadge from '../components/VerifiedBadge';

export default function Mentorship() {
  const { user } = useAuth();
  const [tab, setTab] = useState('discover');
  const [mentors, setMentors] = useState([]);
  const [myProfile, setMyProfile] = useState(null);
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [filters, setFilters] = useState({ q: '', skill: '', availability: 'All' });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Request modal state
  const [requestTarget, setRequestTarget] = useState(null);
  const [reqForm, setReqForm] = useState({ topic: '', message: '', goals: '' });

  // Mentor registration state
  const [mentorForm, setMentorForm] = useState({
    expertise: '',
    industries: '',
    yearsExperience: 5,
    availability: 'Bi-weekly',
    bio: '',
    maxMentees: 5,
  });

  // Inline chat input per request id
  const [chatText, setChatText] = useState({});

  const loadAll = async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (filters.q) sp.set('q', filters.q);
      if (filters.skill) sp.set('skill', filters.skill);
      if (filters.availability !== 'All') sp.set('availability', filters.availability);

      const [mentorRes, reqRes] = await Promise.all([
        apiRequest(`/mentorship/mentors?${sp.toString()}`),
        apiRequest('/mentorship/requests'),
      ]);

      setMentors(mentorRes.mentors || []);
      setMyProfile(mentorRes.myProfile || null);
      if (mentorRes.myProfile) {
        setMentorForm({
          expertise: (mentorRes.myProfile.expertise || []).join(', '),
          industries: (mentorRes.myProfile.industries || []).join(', '),
          yearsExperience: mentorRes.myProfile.yearsExperience || 0,
          availability: mentorRes.myProfile.availability || 'Bi-weekly',
          bio: mentorRes.myProfile.bio || '',
          maxMentees: mentorRes.myProfile.maxMentees || 5,
        });
      }
      setRequests({
        incoming: reqRes.incoming || [],
        outgoing: reqRes.outgoing || [],
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRegisterMentor = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/mentorship/register', { method: 'POST', body: mentorForm });
      setToast('Mentor profile saved and published!');
      setTab('discover');
      loadAll();
    } catch (err) {
      setToast(err.message);
    }
  };

  const handlePauseMentor = async () => {
    try {
      await apiRequest('/mentorship/register', { method: 'DELETE' });
      setToast('Mentor profile paused.');
      loadAll();
    } catch (err) {
      setToast(err.message);
    }
  };

  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!requestTarget) return;
    try {
      await apiRequest(`/mentorship/request/${requestTarget.user._id}`, {
        method: 'POST',
        body: reqForm,
      });
      setToast(`Mentorship request sent to ${requestTarget.user.name}.`);
      setRequestTarget(null);
      setReqForm({ topic: '', message: '', goals: '' });
      loadAll();
    } catch (err) {
      setToast(err.message);
    }
  };

  const handleRespond = async (requestId, status) => {
    try {
      await apiRequest(`/mentorship/requests/${requestId}/respond`, {
        method: 'PUT',
        body: { status },
      });
      setToast(`Request ${status}.`);
      loadAll();
    } catch (err) {
      setToast(err.message);
    }
  };

  const handleSendMessage = async (requestId) => {
    const text = (chatText[requestId] || '').trim();
    if (!text) return;
    try {
      await apiRequest(`/mentorship/requests/${requestId}/messages`, {
        method: 'POST',
        body: { text },
      });
      setChatText({ ...chatText, [requestId]: '' });
      loadAll();
    } catch (err) {
      setToast(err.message);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <span className="badge mb-2">Career Guidance</span>
          <h1 className="page-title flex items-center gap-2">
            <ChalkboardTeacher size={26} /> Alumni Mentorship Hub
          </h1>
          <p className="page-subtitle">
            Connect with experienced alumni mentors for career advice, mock interviews, and industry insights
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('discover')}
            className={`btn btn-sm ${tab === 'discover' ? 'btn-primary' : 'btn-outline'}`}
          >
            Discover Mentors ({mentors.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('requests')}
            className={`btn btn-sm ${tab === 'requests' ? 'btn-primary' : 'btn-outline'}`}
          >
            Requests & Sessions ({requests.incoming.length + requests.outgoing.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('become')}
            className={`btn btn-sm ${tab === 'become' ? 'btn-primary' : 'btn-outline'}`}
          >
            {myProfile ? 'Edit Mentor Profile' : 'Become a Mentor'}
          </button>
        </div>
      </div>

      {toast && <div className="alert-success">{toast}</div>}

      {tab === 'discover' && (
        <>
          <div className="card mb-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadAll();
              }}
              className="grid gap-3 md:grid-cols-4"
            >
              <div className="relative md:col-span-2">
                <MagnifyingGlass size={15} className="pointer-events-none absolute left-3 top-3 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  placeholder="Search mentor name, company, or expertise..."
                  value={filters.q}
                  onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                  className="pl-9"
                />
              </div>
              <input
                type="text"
                placeholder="Filter by skill (e.g. React, PM)"
                value={filters.skill}
                onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
              />
              <div className="flex gap-2">
                <select
                  value={filters.availability}
                  onChange={(e) => setFilters({ ...filters, availability: e.target.value })}
                >
                  <option value="All">Any Availability</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Bi-weekly">Bi-weekly</option>
                  <option value="Monthly">Monthly</option>
                  <option value="Open">Open</option>
                </select>
                <button type="submit" className="btn btn-primary btn-sm shrink-0">Filter</button>
              </div>
            </form>
          </div>

          {loading ? (
            <div className="card">Loading mentors...</div>
          ) : mentors.length === 0 ? (
            <div className="card text-center py-8">
              <p className="body-4 text-[var(--text-secondary)] mb-3">No mentors found matching your filters.</p>
              <button type="button" onClick={() => setTab('become')} className="btn btn-primary btn-sm">
                Become the first mentor
              </button>
            </div>
          ) : (
            <div className="grid-2">
              {mentors.map((m) => {
                const isSelf = m.user._id === user._id;
                return (
                  <div key={m._id} className="card flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={m.user.name} src={m.user.avatar} size={46} />
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Link to={`/profile/${m.user._id}`} className="title-3 hover:underline">
                                {m.user.name}
                              </Link>
                              <VerifiedBadge status={m.user.verificationStatus} />
                            </div>
                            <div className="body-6 text-[var(--text-secondary)]">
                              {m.user.headline || `${m.user.jobTitle || 'Alumnus'} ${m.user.company ? `at ${m.user.company}` : ''}`}
                            </div>
                            <div className="caption-4 text-[var(--text-secondary)]">
                              {m.user.institution} {m.user.batchYear ? `· Batch ${m.user.batchYear}` : ''}
                            </div>
                          </div>
                        </div>
                        <span className="badge">{m.yearsExperience}+ yrs · {m.availability}</span>
                      </div>

                      <p className="body-5 text-[var(--text-secondary)] mb-3">{m.bio}</p>

                      <div className="flex flex-wrap gap-1.5">
                        {m.expertise.map((s) => (
                          <span key={s} className="badge">{s}</span>
                        ))}
                        {m.industries.map((ind) => (
                          <span key={ind} className="badge">{ind}</span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                      <Link to={`/profile/${m.user._id}`} className="btn btn-outline btn-sm">
                        View Profile
                      </Link>
                      {isSelf ? (
                        <span className="badge">Your Mentor Profile</span>
                      ) : m.myRequest ? (
                        <button
                          type="button"
                          onClick={() => setTab('requests')}
                          className="btn btn-outline btn-sm"
                        >
                          Status: {m.myRequest.status}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setRequestTarget(m)}
                          className="btn btn-primary btn-sm"
                        >
                          Request Mentorship
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === 'requests' && (
        <div className="grid-2">
          <div className="space-y-4">
            <h2 className="title-2">Incoming Mentorship Requests (As Mentor)</h2>
            {requests.incoming.length === 0 ? (
              <div className="card body-5 text-[var(--text-secondary)]">No incoming mentorship requests yet.</div>
            ) : (
              requests.incoming.map((r) => (
                <div key={r._id} className="card space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={r.mentee?.name} src={r.mentee?.avatar} size={38} />
                      <div>
                        <div className="title-4 flex items-center gap-1.5">
                          <span>{r.mentee?.name}</span>
                          <VerifiedBadge status={r.mentee?.verificationStatus} />
                        </div>
                        <div className="caption-4 text-[var(--text-secondary)]">
                          {r.mentee?.institution} {r.mentee?.batchYear ? `· Batch ${r.mentee.batchYear}` : ''}
                        </div>
                      </div>
                    </div>
                    <span className="badge">{r.status}</span>
                  </div>
                  <div>
                    <div className="title-4">Topic: {r.topic}</div>
                    <p className="body-6 text-[var(--text-secondary)] mt-1">{r.message}</p>
                    {r.goals && <p className="caption-4 text-[var(--text-secondary)] mt-1">Goals: {r.goals}</p>}
                  </div>

                  {r.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleRespond(r._id, 'approved')}
                        className="btn btn-primary btn-sm"
                      >
                        <Check size={14} /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRespond(r._id, 'declined')}
                        className="btn btn-outline btn-sm"
                      >
                        <X size={14} /> Decline
                      </button>
                    </div>
                  )}

                  {r.status === 'approved' && (
                    <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                      <div className="caption-3">Mentorship Chat</div>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {(r.messages || []).map((msg, idx) => (
                          <div key={idx} className="rounded-lg bg-[var(--bg-surface)] px-3 py-1.5 body-6">
                            <strong>{msg.sender?.name}:</strong> {msg.text}
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Write a message..."
                          value={chatText[r._id] || ''}
                          onChange={(e) => setChatText({ ...chatText, [r._id]: e.target.value })}
                        />
                        <button
                          type="button"
                          onClick={() => handleSendMessage(r._id)}
                          className="btn btn-primary btn-sm shrink-0"
                        >
                          <PaperPlaneTilt size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="space-y-4">
            <h2 className="title-2">My Outgoing Requests (As Mentee)</h2>
            {requests.outgoing.length === 0 ? (
              <div className="card body-5 text-[var(--text-secondary)]">You have not sent any mentorship requests yet.</div>
            ) : (
              requests.outgoing.map((r) => (
                <div key={r._id} className="card space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={r.mentor?.name} src={r.mentor?.avatar} size={38} />
                      <div>
                        <div className="title-4 flex items-center gap-1.5">
                          <span>{r.mentor?.name}</span>
                          <VerifiedBadge status={r.mentor?.verificationStatus} />
                        </div>
                        <div className="caption-4 text-[var(--text-secondary)]">
                          {r.mentor?.headline || r.mentor?.company}
                        </div>
                      </div>
                    </div>
                    <span className="badge">{r.status}</span>
                  </div>
                  <div>
                    <div className="title-4">Topic: {r.topic}</div>
                    <p className="body-6 text-[var(--text-secondary)] mt-1">{r.message}</p>
                  </div>

                  {r.status === 'approved' && (
                    <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                      <div className="caption-3">Mentorship Chat</div>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {(r.messages || []).map((msg, idx) => (
                          <div key={idx} className="rounded-lg bg-[var(--bg-surface)] px-3 py-1.5 body-6">
                            <strong>{msg.sender?.name}:</strong> {msg.text}
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Write a message to your mentor..."
                          value={chatText[r._id] || ''}
                          onChange={(e) => setChatText({ ...chatText, [r._id]: e.target.value })}
                        />
                        <button
                          type="button"
                          onClick={() => handleSendMessage(r._id)}
                          className="btn btn-primary btn-sm shrink-0"
                        >
                          <PaperPlaneTilt size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'become' && (
        <div className="card max-w-2xl">
          <h2 className="title-2 mb-4">
            {myProfile ? 'Update Your Mentor Profile' : 'Register as an Alumni Mentor'}
          </h2>
          <form onSubmit={handleRegisterMentor} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="label">Skills & Expertise (comma-separated) *</label>
                <input
                  type="text"
                  required
                  className="input w-full"
                  placeholder="System Design, React, Product Strategy"
                  value={mentorForm.expertise}
                  onChange={(e) => setMentorForm({ ...mentorForm, expertise: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Industries (comma-separated)</label>
                <input
                  type="text"
                  className="input w-full"
                  placeholder="FinTech, Cloud, AI"
                  value={mentorForm.industries}
                  onChange={(e) => setMentorForm({ ...mentorForm, industries: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <label className="label">Years of Experience</label>
                <input
                  type="number"
                  min="0"
                  className="input w-full"
                  value={mentorForm.yearsExperience}
                  onChange={(e) => setMentorForm({ ...mentorForm, yearsExperience: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Availability</label>
                <select
                  className="select w-full"
                  value={mentorForm.availability}
                  onChange={(e) => setMentorForm({ ...mentorForm, availability: e.target.value })}
                >
                  <option value="Weekly">Weekly</option>
                  <option value="Bi-weekly">Bi-weekly</option>
                  <option value="Monthly">Monthly</option>
                  <option value="Open">Open</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Max Mentees</label>
                <input
                  type="number"
                  min="1"
                  max="25"
                  className="input w-full"
                  value={mentorForm.maxMentees}
                  onChange={(e) => setMentorForm({ ...mentorForm, maxMentees: e.target.value })}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="label">Mentorship Bio & How You Can Help *</label>
              <textarea
                rows={4}
                required
                className="textarea w-full"
                placeholder="Share your career journey and what topics you love mentoring on..."
                value={mentorForm.bio}
                onChange={(e) => setMentorForm({ ...mentorForm, bio: e.target.value })}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="submit" className="btn btn-primary">
                {myProfile ? 'Save Mentor Profile' : 'Publish Mentor Profile'}
              </button>
              {myProfile && (
                <button type="button" onClick={handlePauseMentor} className="btn btn-outline">
                  Pause Mentor Profile
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {requestTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="card w-full max-w-lg space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="title-3">Request Mentorship from {requestTarget.user.name}</h3>
              <button type="button" onClick={() => setRequestTarget(null)} className="btn btn-outline btn-sm px-2">
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSendRequest} className="space-y-3">
              <div className="form-group">
                <label>Topic *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Transitioning into Staff Engineering"
                  value={reqForm.topic}
                  onChange={(e) => setReqForm({ ...reqForm, topic: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Introduction & Message *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Tell your mentor about your background and why you reached out..."
                  value={reqForm.message}
                  onChange={(e) => setReqForm({ ...reqForm, message: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Goals (optional)</label>
                <input
                  type="text"
                  placeholder="Resume review, career roadmap, mock interview"
                  value={reqForm.goals}
                  onChange={(e) => setReqForm({ ...reqForm, goals: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRequestTarget(null)} className="btn btn-outline btn-sm">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">Send Request</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
