import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  ChatCircle,
  Heart,
  ImageSquare,
  Plus,
  Tag,
  Trash,
  X,
} from '@phosphor-icons/react';
import { apiRequest, resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import VerifiedBadge from '../components/VerifiedBadge';

export default function ThenAndNow() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [alumni, setAlumni] = useState([]);
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [commentText, setCommentText] = useState({});

  const [form, setForm] = useState({
    caption: '',
    thenYear: '',
    nowYear: String(new Date().getFullYear()),
    institution: user?.institution || '',
    tags: '',
    taggedUsers: [],
    thenImageUrl: '',
    nowImageUrl: '',
  });
  const [thenFile, setThenFile] = useState(null);
  const [nowFile, setNowFile] = useState(null);

  const loadFeed = async (q = query) => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q) sp.set('q', q);
      const [feedRes, usersRes] = await Promise.all([
        apiRequest(`/then-now?${sp.toString()}`),
        apiRequest('/users'),
      ]);
      setPosts(feedRes || []);
      setAlumni(usersRes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('caption', form.caption);
      fd.append('thenYear', form.thenYear);
      fd.append('nowYear', form.nowYear);
      fd.append('institution', form.institution);
      fd.append('tags', form.tags);
      fd.append('taggedUsers', JSON.stringify(form.taggedUsers));
      if (thenFile) fd.append('thenImage', thenFile);
      else if (form.thenImageUrl) fd.append('thenImageUrl', form.thenImageUrl);
      if (nowFile) fd.append('nowImage', nowFile);
      else if (form.nowImageUrl) fd.append('nowImageUrl', form.nowImageUrl);

      await apiRequest('/then-now', { method: 'POST', body: fd, isFormData: true });
      setToast('Then & Now memory published!');
      setShowForm(false);
      setThenFile(null);
      setNowFile(null);
      setForm({
        caption: '',
        thenYear: '',
        nowYear: String(new Date().getFullYear()),
        institution: user?.institution || '',
        tags: '',
        taggedUsers: [],
        thenImageUrl: '',
        nowImageUrl: '',
      });
      loadFeed();
    } catch (err) {
      setToast(err.message);
    }
  };

  const handleLike = async (id) => {
    try {
      const updated = await apiRequest(`/then-now/${id}/like`, { method: 'PUT' });
      setPosts((prev) => prev.map((p) => (p._id === id ? updated : p)));
    } catch (err) {
      setToast(err.message);
    }
  };

  const handleComment = async (id) => {
    const text = (commentText[id] || '').trim();
    if (!text) return;
    try {
      const updated = await apiRequest(`/then-now/${id}/comment`, {
        method: 'POST',
        body: { text },
      });
      setPosts((prev) => prev.map((p) => (p._id === id ? updated : p)));
      setCommentText({ ...commentText, [id]: '' });
    } catch (err) {
      setToast(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/then-now/${id}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      setToast(err.message);
    }
  };

  const toggleTaggedUser = (uid) => {
    setForm((prev) => ({
      ...prev,
      taggedUsers: prev.taggedUsers.includes(uid)
        ? prev.taggedUsers.filter((id) => id !== uid)
        : [...prev.taggedUsers, uid],
    }));
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <span className="badge mb-2">Nostalgia Feed</span>
          <h1 className="page-title flex items-center gap-2">
            <ImageSquare size={26} /> Then & Now
          </h1>
          <p className="page-subtitle">
            Compare your old school or college days with where life has taken you today
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="btn btn-primary btn-sm"
        >
          {showForm ? <X size={15} /> : <Plus size={15} />}
          <span>{showForm ? 'Close' : 'Share Then & Now'}</span>
        </button>
      </div>

      {toast && <div className="alert-success">{toast}</div>}

      {showForm && (
        <div className="card mb-6">
          <h3 className="title-3 mb-4">Post a Then & Now Comparison</h3>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
                <div className="title-4 flex items-center gap-2">
                  <Camera size={16} /> Old Photo ("Then") *
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setThenFile(e.target.files?.[0] || null)}
                />
                <input
                  type="url"
                  placeholder="Or paste image URL..."
                  value={form.thenImageUrl}
                  onChange={(e) => setForm({ ...form, thenImageUrl: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="Year (e.g. 2016)"
                  value={form.thenYear}
                  onChange={(e) => setForm({ ...form, thenYear: e.target.value })}
                />
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
                <div className="title-4 flex items-center gap-2">
                  <Camera size={16} /> Recent Photo ("Now") *
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setNowFile(e.target.files?.[0] || null)}
                />
                <input
                  type="url"
                  placeholder="Or paste image URL..."
                  value={form.nowImageUrl}
                  onChange={(e) => setForm({ ...form, nowImageUrl: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="Year (e.g. 2026)"
                  value={form.nowYear}
                  onChange={(e) => setForm({ ...form, nowYear: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Caption / Story *</label>
              <textarea
                rows={3}
                required
                placeholder="Tell the story behind these two photos..."
                value={form.caption}
                onChange={(e) => setForm({ ...form, caption: e.target.value })}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="form-group">
                <label>School / College</label>
                <input
                  type="text"
                  value={form.institution}
                  onChange={(e) => setForm({ ...form, institution: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Tags (comma-separated)</label>
                <input
                  type="text"
                  placeholder="hostel, convocation, batch2018"
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                />
              </div>
            </div>

            {alumni.length > 0 && (
              <div className="form-group">
                <label>Tag Alumni Friends</label>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-lg border border-[var(--border-subtle)]">
                  {alumni.slice(0, 20).map((a) => {
                    const selected = form.taggedUsers.includes(a._id);
                    return (
                      <button
                        key={a._id}
                        type="button"
                        onClick={() => toggleTaggedUser(a._id)}
                        className={`btn btn-sm ${selected ? 'btn-primary' : 'btn-outline'}`}
                      >
                        <Tag size={12} /> {a.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary">Publish Then & Now</button>
          </form>
        </div>
      )}

      <div className="card mb-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadFeed();
          }}
          className="flex flex-wrap gap-3"
        >
          <input
            type="text"
            placeholder="Search captions, colleges, or #tags..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 min-w-[220px]"
          />
          <button type="submit" className="btn btn-primary btn-sm">Search Feed</button>
        </form>
      </div>

      {loading ? (
        <div className="card">Loading Then & Now feed...</div>
      ) : posts.length === 0 ? (
        <div className="card text-center py-10">
          <p className="body-4 text-[var(--text-secondary)] mb-3">No Then & Now memories shared yet.</p>
          <button type="button" onClick={() => setShowForm(true)} className="btn btn-primary btn-sm">
            Share the first Then & Now
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => {
            const liked = (post.likes || []).some((id) => id === user._id || id?._id === user._id);
            const canDelete =
              post.author?._id === user._id ||
              user.role === 'super_admin' ||
              user.role === 'community_admin';
            return (
              <article key={post._id} className="card space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={post.author?.name} src={post.author?.avatar} size={42} />
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Link to={`/profile/${post.author?._id}`} className="title-4 hover:underline">
                          {post.author?.name}
                        </Link>
                        <VerifiedBadge status={post.author?.verificationStatus} />
                      </div>
                      <div className="caption-4 text-[var(--text-secondary)]">
                        {post.institution || post.author?.institution} · {new Date(post.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(post._id)}
                      className="btn btn-outline btn-sm px-2"
                      aria-label="Delete post"
                    >
                      <Trash size={14} />
                    </button>
                  )}
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                    <span className="badge absolute left-3 top-3 z-10">
                      Then {post.thenYear ? `· ${post.thenYear}` : ''}
                    </span>
                    <img
                      src={resolveMediaUrl(post.thenImage)}
                      alt={`Then ${post.thenYear || ''}`}
                      className="h-72 w-full object-cover"
                    />
                  </div>
                  <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                    <span className="badge badge-success absolute left-3 top-3 z-10">
                      Now {post.nowYear ? `· ${post.nowYear}` : ''}
                    </span>
                    <img
                      src={resolveMediaUrl(post.nowImage)}
                      alt={`Now ${post.nowYear || ''}`}
                      className="h-72 w-full object-cover"
                    />
                  </div>
                </div>

                <p className="body-4">{post.caption}</p>

                <div className="flex flex-wrap items-center gap-2">
                  {(post.tags || []).map((t) => (
                    <span key={t} className="badge">#{t}</span>
                  ))}
                  {(post.taggedUsers || []).map((u) => (
                    <Link key={u._id} to={`/profile/${u._id}`} className="badge">
                      @{u.name}
                    </Link>
                  ))}
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => handleLike(post._id)}
                    className={`btn btn-sm ${liked ? 'btn-primary' : 'btn-outline'}`}
                  >
                    <Heart size={15} weight={liked ? 'fill' : 'regular'} />
                    <span>{(post.likes || []).length}</span>
                  </button>
                  <span className="caption-3 text-[var(--text-secondary)] flex items-center gap-1.5">
                    <ChatCircle size={15} /> {(post.comments || []).length} comments
                  </span>
                </div>

                <div className="space-y-2">
                  {(post.comments || []).map((c, idx) => (
                    <div key={idx} className="rounded-lg bg-[var(--bg-surface)] px-3 py-2 body-6">
                      <strong>{c.user?.name}:</strong> {c.text}
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Write a comment..."
                      value={commentText[post._id] || ''}
                      onChange={(e) => setCommentText({ ...commentText, [post._id]: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => handleComment(post._id)}
                      className="btn btn-primary btn-sm shrink-0"
                    >
                      Comment
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
