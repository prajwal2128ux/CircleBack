import { useEffect, useState } from 'react';
import { Heart, ImagePlus, MessageCircle, Trash2 } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';

export default function MemoryLane() {
  const { user } = useAuth();
  const [memories, setMemories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', caption: '', institution: '', yearTag: '', location: '', imageUrl: '' });
  const [imageFile, setImageFile] = useState(null);
  const [commentText, setCommentText] = useState({});
  const [filterQ, setFilterQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const loadMemories = async (q = filterQ) => {
    setLoading(true);
    try {
      const data = await apiRequest(`/memories${q ? `?q=${encodeURIComponent(q)}` : ''}`);
      setMemories(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMemories();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (imageFile) fd.append('imageFile', imageFile);

      const created = await apiRequest('/memories', { method: 'POST', body: fd, isFormData: true });
      setMemories([created, ...memories]);
      setShowModal(false);
      setForm({ title: '', caption: '', institution: '', yearTag: '', location: '', imageUrl: '' });
      setImageFile(null);
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleLike = async (id) => {
    const res = await apiRequest(`/memories/${id}/like`, { method: 'PUT' });
    setMemories(memories.map((m) => (m._id === id ? { ...m, likes: res.likes } : m)));
  };

  const handleComment = async (e, id) => {
    e.preventDefault();
    const text = commentText[id];
    if (!text?.trim()) return;
    const updated = await apiRequest(`/memories/${id}/comment`, { method: 'POST', body: { text } });
    setMemories(memories.map((m) => (m._id === id ? updated : m)));
    setCommentText({ ...commentText, [id]: '' });
  };

  const handleDelete = async (id) => {
    await apiRequest(`/memories/${id}`, { method: 'DELETE' });
    setMemories(memories.filter((m) => m._id !== id));
  };

  return (
    <div className="container fade-in" style={{ maxWidth: 880 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Memory Lane</h1>
          <p className="page-subtitle">Share throwback photos, campus stories, and unforgettable moments</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <ImagePlus size={16} /> Share a Memory
        </button>
      </div>

      <div className="card" style={{ marginBottom: 20, display: 'flex', gap: 10 }}>
        <input
          className="input"
          placeholder="Filter memories by title, caption, or school..."
          value={filterQ}
          onChange={(e) => setFilterQ(e.target.value)}
        />
        <button className="btn btn-outline" onClick={() => loadMemories(filterQ)}>
          Search
        </button>
      </div>

      {loading ? (
        <div className="card">Loading memories...</div>
      ) : memories.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          No memories yet. Be the first to post a throwback!
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 20 }}>
          {memories.map((m) => {
            const liked = m.likes.includes(user._id);
            const canDelete = m.author._id === user._id || user.role === 'super_admin';
            return (
              <div key={m._id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar src={m.author.avatar} name={m.author.name} size={42} />
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{m.author.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {m.institution} {m.yearTag ? `• ${m.yearTag}` : ''} {m.location ? `• ${m.location}` : ''}
                      </div>
                    </div>
                  </div>
                  {canDelete && (
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(m._id)}>
                      <Trash2 size={16} color="var(--danger)" />
                    </button>
                  )}
                </div>

                <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--navy-900)', marginBottom: 6 }}>{m.title}</h3>
                <p style={{ fontSize: 14, color: 'var(--text-main)', marginBottom: 12 }}>{m.caption}</p>

                {m.imageUrl && (
                  <img
                    src={resolveMediaUrl(m.imageUrl)}
                    alt={m.title}
                    style={{ width: '100%', maxHeight: 420, objectFit: 'cover', borderRadius: 10, marginBottom: 12 }}
                  />
                )}

                <div style={{ display: 'flex', gap: 16, paddingTop: 10, borderTop: '1px solid var(--border)', marginBottom: 12 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleLike(m._id)} style={{ color: liked ? 'var(--danger)' : 'var(--text-muted)' }}>
                    <Heart size={16} fill={liked ? 'currentColor' : 'none'} /> {m.likes.length} Likes
                  </button>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)' }}>
                    <MessageCircle size={16} /> {m.comments.length} Comments
                  </span>
                </div>

                <div style={{ display: 'grid', gap: 8 }}>
                  {m.comments.map((c, idx) => (
                    <div key={idx} style={{ background: 'var(--navy-50)', padding: '8px 12px', borderRadius: 8, fontSize: 13 }}>
                      <strong>{c.user?.name || 'Alumni'}: </strong>
                      <span>{c.text}</span>
                    </div>
                  ))}
                  <form onSubmit={(e) => handleComment(e, m._id)} style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <input
                      className="input"
                      placeholder="Write a comment..."
                      value={commentText[m._id] || ''}
                      onChange={(e) => setCommentText({ ...commentText, [m._id]: e.target.value })}
                    />
                    <button className="btn btn-primary btn-sm" type="submit">Post</button>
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
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 14 }}>Share a Memory</h2>
            {err && <div className="alert-error">{err}</div>}
            <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12 }}>
              <div>
                <label className="label">Title *</label>
                <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Annual Fest 2017" />
              </div>
              <div>
                <label className="label">Story / Caption *</label>
                <textarea className="textarea" rows={3} required value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} />
              </div>
              <div className="grid-2">
                <div>
                  <label className="label">Institution</label>
                  <input className="input" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} placeholder={user.institution} />
                </div>
                <div>
                  <label className="label">Year</label>
                  <input className="input" value={form.yearTag} onChange={(e) => setForm({ ...form, yearTag: e.target.value })} placeholder="e.g. 2017" />
                </div>
              </div>
              <div>
                <label className="label">Upload Photo (optional)</label>
                <input className="input" type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0])} />
              </div>
              <div>
                <label className="label">Or Image URL (optional)</label>
                <input className="input" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Post Memory</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
