import { useEffect, useState } from 'react';
import { Calendar, HeartHandshake, MapPin, Plus, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Volunteer() {
  const { user } = useAuth();
  const [drives, setDrives] = useState([]);
  const [cause, setCause] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    cause: 'Community',
    organization: '',
    location: '',
    date: '',
    spotsNeeded: 25,
    description: '',
  });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = cause !== 'All' ? `?cause=${encodeURIComponent(cause)}` : '';
      const data = await apiRequest(`/volunteers${params}`);
      setDrives(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [cause]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const created = await apiRequest('/volunteers', { method: 'POST', body: form });
    setDrives([...drives, created]);
    setShowModal(false);
    setForm({ title: '', cause: 'Community', organization: '', location: '', date: '', spotsNeeded: 25, description: '' });
  };

  const handleJoin = async (id) => {
    const updated = await apiRequest(`/volunteers/${id}/join`, { method: 'PUT' });
    setDrives(drives.map((d) => (d._id === id ? updated : d)));
  };

  const handleDelete = async (id) => {
    await apiRequest(`/volunteers/${id}`, { method: 'DELETE' });
    setDrives(drives.filter((d) => d._id !== id));
  };

  return (
    <div className="container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Volunteer Connect</h1>
          <p className="page-subtitle">Collaborate on social impact, mentorship, and community drives</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Start an Initiative
        </button>
      </div>

      <div className="card" style={{ marginBottom: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {['All', 'Education', 'Environment', 'Healthcare', 'Community', 'Mentorship'].map((c) => (
          <button
            key={c}
            className={`btn btn-sm ${cause === c ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setCause(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card">Loading volunteer opportunities...</div>
      ) : (
        <div className="grid-2">
          {drives.map((d) => {
            const signedUp = d.volunteers.some((v) => (v._id || v) === user._id);
            const canDelete = d.organizer?._id === user._id || user.role === 'super_admin';
            return (
              <div key={d._id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span className="badge badge-success"><HeartHandshake size={12} /> {d.cause}</span>
                    {canDelete && (
                      <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(d._id)}>
                        <Trash2 size={15} color="var(--danger)" />
                      </button>
                    )}
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 4 }}>{d.title}</h3>
                  {d.organization && <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--navy-700)', marginBottom: 8 }}>{d.organization}</p>}
                  <div style={{ display: 'grid', gap: 5, fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><Calendar size={14} /> {new Date(d.date).toLocaleDateString()}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><MapPin size={14} /> {d.location}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><Users size={14} /> {d.volunteers.length} / {d.spotsNeeded} volunteers joined</span>
                  </div>
                  <p style={{ fontSize: 14 }}>{d.description}</p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Lead: {d.organizer?.name}</span>
                  <button className={`btn btn-sm ${signedUp ? 'btn-outline' : 'btn-primary'}`} onClick={() => handleJoin(d._id)}>
                    {signedUp ? 'Withdraw' : 'Volunteer Now'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 14 }}>Create Volunteer Initiative</h2>
            <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12 }}>
              <input className="input" required placeholder="Initiative Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <div className="grid-2">
                <select className="select" value={form.cause} onChange={(e) => setForm({ ...form, cause: e.target.value })}>
                  <option value="Community">Community</option>
                  <option value="Education">Education</option>
                  <option value="Environment">Environment</option>
                  <option value="Healthcare">Healthcare</option>
                  <option value="Mentorship">Mentorship</option>
                </select>
                <input className="input" placeholder="Partner Organization" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
              </div>
              <div className="grid-2">
                <input className="input" required placeholder="Location *" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                <input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
              <textarea className="textarea" rows={3} required placeholder="How volunteers will help *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Publish</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
