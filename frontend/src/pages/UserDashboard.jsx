import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Bell,
  Briefcase,
  CalendarBlank,
  Compass,
  Image as ImageIcon,
  PaperPlaneTilt,
  UserPlus,
  UsersThree,
} from '@phosphor-icons/react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';

const BASE_EASE = [0.22, 1, 0.36, 1];

export default function UserDashboard() {
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const [data, setData] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const loadDashboard = async () => {
    try {
      const [dashRes, usersRes, notifRes] = await Promise.all([
        apiRequest('/dashboard/user'),
        apiRequest('/users'),
        apiRequest('/notifications'),
      ]);
      setData(dashRes);
      setSuggestions(
        usersRes.filter((u) => !u.connection || u.connection.status === 'declined').slice(0, 4)
      );
      setNotifications((notifRes.notifications || []).slice(0, 4));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleConnect = async (userId) => {
    try {
      await apiRequest(`/connections/request/${userId}`, { method: 'POST', body: {} });
      setToast('Connection request sent.');
      setSuggestions(suggestions.filter((s) => s._id !== userId));
    } catch (e) {
      setToast(e.message);
    }
  };

  if (loading) {
    return (
      <div className="container space-y-4">
        <div className="h-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
        <div className="grid-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <span className="badge mb-2">Personal feed</span>
          <h1 className="page-title">Welcome back, {user.name.split(' ')[0]}</h1>
          <p className="page-subtitle">Your alumni network, shared memories, events, and career referrals</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/batch-finder" className="btn btn-primary btn-sm button-sm">
            <Compass size={15} /> Find batchmates
          </Link>
          <Link to="/memories" className="btn btn-outline btn-sm button-sm">
            <ImageIcon size={15} /> Share memory
          </Link>
        </div>
      </div>

      {toast && <div className="alert-success">{toast}</div>}

      <div className="grid-4 mb-6">
        {[
          { to: '/connections', label: 'Connections', val: data?.stats.connectionsCount || 0, sub: `${data?.stats.pendingCount || 0} pending requests` },
          { to: '/communities', label: 'Communities', val: data?.stats.communitiesCount || 0, sub: 'Joined chapters' },
          { to: '/memories', label: 'My memories', val: data?.stats.myMemories || 0, sub: 'Shared moments' },
          { to: '/reunions', label: 'Upcoming events', val: data?.upcomingReunions?.length || 0, sub: 'Reunions and mixers' },
        ].map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05, duration: 0.45, ease: BASE_EASE }}
          >
            <Link to={stat.to} className="card card-hover block">
              <div className="caption-4 text-[var(--text-secondary)]">{stat.label}</div>
              <div className="heading-4 text-[var(--text-primary)] mt-1">{stat.val}</div>
              <div className="caption-2 text-[var(--text-secondary)] mt-1">{stat.sub}</div>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-3 space-y-4">
          <div className="card">
            <div className="flex items-center gap-3 mb-4">
              <Avatar src={user.avatar} name={user.name} size={52} />
              <div className="min-w-0">
                <h3 className="title-3 text-[var(--text-primary)] truncate">{user.name}</h3>
                <p className="caption-2 text-[var(--text-secondary)] truncate">
                  {user.headline || user.institution || 'CircleBack member'}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link to="/profile" className="btn btn-outline btn-sm flex-1">Profile</Link>
              <Link to="/settings" className="btn btn-ghost btn-sm">Settings</Link>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h4 className="title-4 text-[var(--text-primary)] flex items-center gap-2">
                <UsersThree size={16} /> Joined communities
              </h4>
              <Link to="/communities" className="caption-3 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">All</Link>
            </div>
            {data?.joinedCommunities?.length === 0 ? (
              <p className="caption-2 text-[var(--text-secondary)]">Join a community to see group updates.</p>
            ) : (
              <div className="space-y-2">
                {data.joinedCommunities.map((c) => (
                  <Link
                    key={c._id}
                    to={`/communities/${c._id}`}
                    className="block rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 caption-1 text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-300"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h4 className="title-4 text-[var(--text-primary)] flex items-center gap-2">
                <Bell size={16} /> Recent activity
              </h4>
              <Link to="/notifications" className="caption-3 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">View</Link>
            </div>
            {notifications.length === 0 ? (
              <p className="caption-2 text-[var(--text-secondary)]">You are all caught up.</p>
            ) : (
              <div className="space-y-2">
                {notifications.map((n) => (
                  <Link
                    key={n._id}
                    to={n.link || '/notifications'}
                    className="block rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 caption-2 hover:border-[var(--border-strong)] transition-colors duration-300"
                  >
                    <div className="caption-3 text-[var(--text-primary)]">{n.title}</div>
                    <div className="text-[var(--text-secondary)] truncate">{n.message}</div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="title-2 text-[var(--text-primary)] flex items-center gap-2">
                <ImageIcon size={18} /> Recent Memory Lane
              </h3>
              <Link to="/memories" className="caption-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">View all</Link>
            </div>
            <div className="space-y-4">
              {data?.recentMemories?.map((m) => (
                <div key={m._id} className="pb-4 border-b border-[var(--border-subtle)] last:border-0 last:pb-0">
                  <div className="flex items-center gap-2.5 mb-2">
                    <Avatar src={m.author?.avatar} name={m.author?.name} size={32} />
                    <div>
                      <div className="caption-3 text-[var(--text-primary)]">{m.author?.name}</div>
                      <div className="caption-5 text-[var(--text-secondary)]">
                        {m.institution} {m.yearTag ? `(${m.yearTag})` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="title-4 text-[var(--text-primary)]">{m.title}</div>
                  <p className="body-6 text-[var(--text-secondary)] mt-1">{m.caption}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="title-2 text-[var(--text-primary)] flex items-center gap-2">
                <Briefcase size={18} /> Latest opportunities
              </h3>
              <Link to="/opportunities" className="caption-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Browse jobs</Link>
            </div>
            <div className="space-y-3">
              {data?.recentJobs?.map((j) => (
                <Link
                  key={j._id}
                  to="/opportunities"
                  className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 hover:border-[var(--border-strong)] transition-colors duration-300"
                >
                  <div>
                    <div className="title-4 text-[var(--text-primary)]">{j.title}</div>
                    <div className="caption-2 text-[var(--text-secondary)]">{j.company}, {j.location}</div>
                  </div>
                  <span className="badge">{j.type}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h4 className="title-4 text-[var(--text-primary)]">Suggested connections</h4>
              <Link to="/batch-finder" className="caption-3 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">See all</Link>
            </div>
            {suggestions.length === 0 ? (
              <p className="caption-2 text-[var(--text-secondary)]">No new suggestions right now.</p>
            ) : (
              <div className="space-y-3">
                {suggestions.map((s) => (
                  <div key={s._id} className="flex items-center justify-between gap-2">
                    <Link to={`/profile/${s._id}`} className="flex items-center gap-2.5 min-w-0">
                      <Avatar src={s.avatar} name={s.name} size={34} />
                      <div className="min-w-0">
                        <div className="caption-3 text-[var(--text-primary)] truncate">{s.name}</div>
                        <div className="caption-5 text-[var(--text-secondary)] truncate">
                          {s.institution || s.company || 'Alumni'}
                        </div>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleConnect(s._id)}
                      className="btn btn-outline btn-sm shrink-0"
                      title="Connect"
                      aria-label={`Connect with ${s.name}`}
                    >
                      <UserPlus size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h4 className="title-4 text-[var(--text-primary)] mb-3 flex items-center gap-2">
              <CalendarBlank size={16} /> Upcoming events
            </h4>
            <div className="space-y-2">
              {data?.upcomingReunions?.map((r) => (
                <Link key={r._id} to="/reunions" className="block rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 hover:border-[var(--border-strong)] transition-colors duration-300">
                  <div className="caption-3 text-[var(--text-primary)]">{r.title}</div>
                  <div className="caption-5 text-[var(--text-secondary)] mt-0.5">
                    {new Date(r.date).toLocaleDateString()} at {r.location}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="card">
            <h4 className="title-4 text-[var(--text-primary)] mb-3 flex items-center gap-2">
              <Compass size={16} /> Explore CircleBack
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <Link to="/alumni-map" className="btn btn-outline btn-sm justify-start">Alumni Map</Link>
              <Link to="/mentorship" className="btn btn-outline btn-sm justify-start">Mentorship</Link>
              <Link to="/then-and-now" className="btn btn-outline btn-sm justify-start">Then & Now</Link>
              <Link to="/opportunities" className="btn btn-outline btn-sm justify-start">Job Referrals</Link>
              <Link to="/reunions" className="btn btn-outline btn-sm justify-start">Reunion Wall</Link>
              <Link to="/verification" className="btn btn-outline btn-sm justify-start">Verification</Link>
            </div>
          </div>

          <div className="card">
            <h4 className="title-4 text-[var(--text-primary)] mb-3 flex items-center gap-2">
              <PaperPlaneTilt size={16} /> Planned trips
            </h4>
            {data?.myTrips?.length === 0 ? (
              <p className="caption-2 text-[var(--text-secondary)]">No trips joined yet.</p>
            ) : (
              <div className="space-y-2">
                {data.myTrips.map((t) => (
                  <Link key={t._id} to="/trips" className="block rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 hover:border-[var(--border-strong)] transition-colors duration-300">
                    <div className="caption-3 text-[var(--text-primary)]">{t.title}</div>
                    <div className="caption-5 text-[var(--text-secondary)]">{t.destination}</div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
