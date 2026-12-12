import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Image as ImageIcon, MapPin, Plus, Trash2, Users, Video } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Reunions() {
  const { user } = useAuth();
  const [reunions, setReunions] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    institution: '',
    batchYear: '',
    date: '',
    time: '18:00',
    location: '',
    isVirtual: false,
    description: '',
    maxAttendees: 150,
  });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/reunions');
      setReunions(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const created = await apiRequest('/reunions', { method: 'POST', body: form });
    setReunions([...reunions, created]);
    setShowModal(false);
    setForm({ title: '', institution: '', batchYear: '', date: '', time: '18:00', location: '', isVirtual: false, description: '', maxAttendees: 150 });
  };

  const handleRsvp = async (id, status) => {
    const updated = await apiRequest(`/reunions/${id}/rsvp`, { method: 'PUT', body: { status } });
    setReunions(reunions.map((r) => (r._id === id ? updated : r)));
  };

  const handleDelete = async (id) => {
    await apiRequest(`/reunions/${id}`, { method: 'DELETE' });
    setReunions(reunions.filter((r) => r._id !== id));
  };

  return (
    <div className="container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reunion Hub</h1>
          <p className="page-subtitle">Organize and RSVP to batch reunions and alumni mixers</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Organize Reunion
        </button>
      </div>

      {loading ? (
        <div className="card">Loading reunions...</div>
      ) : (
        <div className="grid-2">
          {reunions.map((r) => {
            const myRsvp = r.rsvps.find((x) => (x.user?._id || x.user) === user._id)?.status;
            const goingCount = r.rsvps.filter((x) => x.status === 'going').length;
            const canDelete = r.organizer?._id === user._id || user.role !== 'user';
            return (
              <div key={r._id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span className="badge">{r.institution} • {r.batchYear}</span>
                    {canDelete && (
                      <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(r._id)}>
                        <Trash2 size={15} color="var(--danger)" />
                      </button>
                    )}
                  </div>
                  <h3 style={{ fontSize: 19, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 8 }}>{r.title}</h3>
                  <div style={{ display: 'grid', gap: 6, fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Calendar size={14} color="var(--navy-700)" />
                      {new Date(r.date).toLocaleDateString()} at {r.time}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {r.isVirtual ? <Video size={14} color="var(--navy-700)" /> : <MapPin size={14} color="var(--navy-700)" />}
                      {r.location}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Users size={14} color="var(--navy-700)" />
                      {goingCount} going • {r.rsvps.length} total RSVPs
                    </span>
                  </div>
                  <p style={{ fontSize: 14 }}>{r.description}</p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  <button
                    className={`btn btn-sm ${myRsvp === 'going' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => handleRsvp(r._id, myRsvp === 'going' ? 'none' : 'going')}
                  >
                    {myRsvp === 'going' ? 'Going ✓' : 'Going'}
                  </button>
                  <button
                    className={`btn btn-sm ${myRsvp === 'interested' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => handleRsvp(r._id, myRsvp === 'interested' ? 'none' : 'interested')}
                  >
                    {myRsvp === 'interested' ? 'Interested ★' : 'Interested'}
                  </button>
                  <Link to={`/reunions/${r._id}/wall`} className="btn btn-outline btn-sm" style={{ marginLeft: 'auto' }}>
                    <ImageIcon size={14} /> Reunion Wall
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 14 }}>Organize Reunion</h2>
            <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12 }}>
              <input className="input" required placeholder="Reunion Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <div className="grid-2">
                <input className="input" required placeholder="Institution *" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
                <input className="input" placeholder="Batch Year (e.g. 2018)" value={form.batchYear} onChange={(e) => setForm({ ...form, batchYear: e.target.value })} />
              </div>
              <div className="grid-2">
                <input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                <input className="input" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
              </div>
              <input className="input" required placeholder="Venue or Meeting Link *" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                <input type="checkbox" checked={form.isVirtual} onChange={(e) => setForm({ ...form, isVirtual: e.target.checked })} />
                This is a virtual reunion
              </label>
              <textarea className="textarea" rows={3} required placeholder="Event details & schedule *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Reunion</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
