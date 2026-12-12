import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Communities() {
  const { user } = useAuth();
  const [communities, setCommunities] = useState([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', institution: '', category: 'College', batchRange: '', description: '' });
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.append('q', q);
      if (category !== 'All') params.append('category', category);
      const data = await apiRequest(`/communities?${params.toString()}`);
      setCommunities(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [category]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const created = await apiRequest('/communities', { method: 'POST', body: form });
      setCommunities([created, ...communities]);
      setShowModal(false);
      setForm({ name: '', institution: '', category: 'College', batchRange: '', description: '' });
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleJoin = async (id) => {
    try {
      const res = await apiRequest(`/communities/${id}/join`, { method: 'PUT' });
      setCommunities(communities.map((c) => (c._id === id ? { ...c, members: res.members } : c)));
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div className="container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Community Hub</h1>
          <p className="page-subtitle">Join your school, college, and workplace alumni chapters</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Create Community
        </button>
      </div>

      <div className="card" style={{ marginBottom: 20, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <input
          className="input"
          style={{ flex: 1, minWidth: 220 }}
          placeholder="Search communities or institutions..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select className="select" style={{ width: 160 }} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="All">All Categories</option>
          <option value="College">College</option>
          <option value="School">School</option>
          <option value="University">University</option>
          <option value="Workplace">Workplace</option>
          <option value="Interest">Interest</option>
        </select>
        <button className="btn btn-outline" onClick={load}>Search</button>
      </div>

      {loading ? (
        <div className="card">Loading communities...</div>
      ) : (
        <div className="grid-3">
          {communities.map((c) => {
            const isMember = c.members.includes(user._id);
            return (
              <div key={c._id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span className="badge">{c.category}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.batchRange}</span>
                  </div>
                  <Link to={`/communities/${c._id}`} style={{ fontSize: 18, fontWeight: 700, color: 'var(--navy-900)', display: 'block', marginBottom: 4 }}>
                    {c.name}
                  </Link>
                  <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--navy-700)', marginBottom: 8 }}>{c.institution}</p>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{c.description}</p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)' }}>
                    <Users size={15} /> {c.members.length} members
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Link to={`/communities/${c._id}`} className="btn btn-outline btn-sm">Open</Link>
                    <button className={`btn btn-sm ${isMember ? 'btn-ghost' : 'btn-primary'}`} onClick={() => handleJoin(c._id)}>
                      {isMember ? 'Joined' : 'Join'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 14 }}>Create Community</h2>
            {err && <div className="alert-error">{err}</div>}
            <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12 }}>
              <div>
                <label className="label">Community Name *</label>
                <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Oxford MBA 2020" />
              </div>
              <div>
                <label className="label">Institution *</label>
                <input className="input" required value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
              </div>
              <div className="grid-2">
                <div>
                  <label className="label">Category</label>
                  <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option value="College">College</option>
                    <option value="School">School</option>
                    <option value="University">University</option>
                    <option value="Workplace">Workplace</option>
                    <option value="Interest">Interest</option>
                  </select>
                </div>
                <div>
                  <label className="label">Batch Range</label>
                  <input className="input" value={form.batchRange} onChange={(e) => setForm({ ...form, batchRange: e.target.value })} placeholder="e.g. 2015 - 2020" />
                </div>
              </div>
              <div>
                <label className="label">Description *</label>
                <textarea className="textarea" rows={3} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Group</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
