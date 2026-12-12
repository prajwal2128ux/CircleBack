import { useEffect, useState } from 'react';
import { Calendar, MapPin, Plane, Plus, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Trips() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [commentText, setCommentText] = useState({});
  const [form, setForm] = useState({
    title: '',
    destination: '',
    startDate: '',
    endDate: '',
    budgetEstimate: '',
    maxTravelers: 10,
    description: '',
    itineraryText: '',
  });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/trips');
      setTrips(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const itinerary = form.itineraryText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, i) => ({ day: `Day ${i + 1}`, activity: line }));

    const created = await apiRequest('/trips', {
      method: 'POST',
      body: { ...form, itinerary },
    });
    setTrips([...trips, created]);
    setShowModal(false);
    setForm({ title: '', destination: '', startDate: '', endDate: '', budgetEstimate: '', maxTravelers: 10, description: '', itineraryText: '' });
  };

  const handleJoin = async (id) => {
    try {
      const updated = await apiRequest(`/trips/${id}/join`, { method: 'PUT' });
      setTrips(trips.map((t) => (t._id === id ? updated : t)));
    } catch (e) {
      alert(e.message);
    }
  };

  const handleDiscuss = async (e, id) => {
    e.preventDefault();
    const text = commentText[id];
    if (!text?.trim()) return;
    const updated = await apiRequest(`/trips/${id}/discuss`, { method: 'POST', body: { text } });
    setTrips(trips.map((t) => (t._id === id ? updated : t)));
    setCommentText({ ...commentText, [id]: '' });
  };

  const handleDelete = async (id) => {
    await apiRequest(`/trips/${id}`, { method: 'DELETE' });
    setTrips(trips.filter((t) => t._id !== id));
  };

  return (
    <div className="container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Trip Together</h1>
          <p className="page-subtitle">Plan group getaways, road trips, and adventures with old friends</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Plan a Trip
        </button>
      </div>

      {loading ? (
        <div className="card">Loading trips...</div>
      ) : (
        <div className="grid-2">
          {trips.map((t) => {
            const joined = t.participants.some((p) => (p._id || p) === user._id);
            const isOrganizer = t.organizer?._id === user._id || user.role === 'super_admin';
            return (
              <div key={t._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge"><Plane size={12} /> {t.destination}</span>
                  {isOrganizer && (
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(t._id)}>
                      <Trash2 size={15} color="var(--danger)" />
                    </button>
                  )}
                </div>

                <h3 style={{ fontSize: 19, fontWeight: 800, color: 'var(--navy-900)' }}>{t.title}</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 13, color: 'var(--text-muted)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={14} /> {new Date(t.startDate).toLocaleDateString()} – {new Date(t.endDate).toLocaleDateString()}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Users size={14} /> {t.participants.length} / {t.maxTravelers} travelers
                  </span>
                  {t.budgetEstimate && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <MapPin size={14} /> Est. {t.budgetEstimate}
                    </span>
                  )}
                </div>

                <p style={{ fontSize: 14 }}>{t.description}</p>

                {t.itinerary?.length > 0 && (
                  <div style={{ background: 'var(--navy-50)', padding: 12, borderRadius: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--navy-800)', marginBottom: 6 }}>ITINERARY</div>
                    {t.itinerary.map((item, i) => (
                      <div key={i} style={{ fontSize: 13, marginBottom: 3 }}>
                        <strong>{item.day}:</strong> {item.activity}
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Organized by {t.organizer?.name}</span>
                  <button className={`btn btn-sm ${joined ? 'btn-outline' : 'btn-primary'}`} onClick={() => handleJoin(t._id)}>
                    {joined ? 'Leave Trip' : 'Join Trip'}
                  </button>
                </div>

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                  {t.discussions?.map((d, i) => (
                    <div key={i} style={{ fontSize: 12, marginBottom: 4 }}>
                      <strong>{d.user?.name}: </strong>{d.text}
                    </div>
                  ))}
                  <form onSubmit={(e) => handleDiscuss(e, t._id)} style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                    <input
                      className="input"
                      placeholder="Discuss flights, stay, or dates..."
                      value={commentText[t._id] || ''}
                      onChange={(e) => setCommentText({ ...commentText, [t._id]: e.target.value })}
                    />
                    <button className="btn btn-outline btn-sm" type="submit">Send</button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 14 }}>Plan a Group Trip</h2>
            <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12 }}>
              <input className="input" required placeholder="Trip Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <div className="grid-2">
                <input className="input" required placeholder="Destination *" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} />
                <input className="input" placeholder="Budget Estimate (e.g. $1,200)" value={form.budgetEstimate} onChange={(e) => setForm({ ...form, budgetEstimate: e.target.value })} />
              </div>
              <div className="grid-3">
                <div>
                  <label className="label">Start Date *</label>
                  <input className="input" type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
                </div>
                <div>
                  <label className="label">End Date *</label>
                  <input className="input" type="date" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
                </div>
                <div>
                  <label className="label">Max Travelers</label>
                  <input className="input" type="number" min={2} value={form.maxTravelers} onChange={(e) => setForm({ ...form, maxTravelers: e.target.value })} />
                </div>
              </div>
              <textarea className="textarea" rows={2} required placeholder="Trip overview *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <textarea className="textarea" rows={3} placeholder="Itinerary (one activity per line)" value={form.itineraryText} onChange={(e) => setForm({ ...form, itineraryText: e.target.value })} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Trip</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
