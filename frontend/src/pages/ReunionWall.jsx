import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarBlank,
  ChatCircle,
  HandsClapping,
  Heart,
  MapPin,
  PaperPlaneTilt,
  Smiley,
  Sparkle,
  Trash,
  Users,
} from '@phosphor-icons/react';
import { apiRequest, resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import VerifiedBadge from '../components/VerifiedBadge';

const REACTIONS = [
  { key: 'heart', label: 'Love', icon: Heart },
  { key: 'celebrate', label: 'Celebrate', icon: Sparkle },
  { key: 'clap', label: 'Applause', icon: HandsClapping },
  { key: 'laugh', label: 'Laugh', icon: Smiley },
];

export default function ReunionWall() {
  const { id } = useParams();
  const { user } = useAuth();
  const [reunion, setReunion] = useState(null);
  const [posts, setPosts] = useState([]);
  const [caption, setCaption] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaUrl, setMediaUrl] = useState('');
  const [commentText, setCommentText] = useState({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const loadWall = async () => {
    setLoading(true);
    try {
      const [rRes, wRes] = await Promise.all([
        apiRequest(`/reunions/${id}`),
        apiRequest(`/reunions/${id}/wall`),
      ]);
      setReunion(rRes);
      setPosts(wRes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWall();
  }, [id]);

  const handlePost = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('caption', caption);
      if (mediaFile) fd.append('media', mediaFile);
      else if (mediaUrl) fd.append('mediaUrl', mediaUrl);

      const created = await apiRequest(`/reunions/${id}/wall`, {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      setPosts((prev) => [created, ...prev]);
      setCaption('');
      setMediaFile(null);
      setMediaUrl('');
      setToast('Shared on the Reunion Wall!');
    } catch (err) {
      setToast(err.message);
    }
  };

  const handleReact = async (postId, emoji) => {
    try {
      const updated = await apiRequest(`/reunions/${id}/wall/${postId}/react`, {
        method: 'PUT',
        body: { emoji },
      });
      setPosts((prev) => prev.map((p) => (p._id === postId ? updated : p)));
    } catch (err) {
      setToast(err.message);
    }
  };

  const handleComment = async (postId) => {
    const text = (commentText[postId] || '').trim();
    if (!text) return;
    try {
      const updated = await apiRequest(`/reunions/${id}/wall/${postId}/comment`, {
        method: 'POST',
        body: { text },
      });
      setPosts((prev) => prev.map((p) => (p._id === postId ? updated : p)));
      setCommentText({ ...commentText, [postId]: '' });
    } catch (err) {
      setToast(err.message);
    }
  };

  const handleDelete = async (postId) => {
    try {
      await apiRequest(`/reunions/${id}/wall/${postId}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p._id !== postId));
    } catch (err) {
      setToast(err.message);
    }
  };

  if (loading) return <div className="container">Loading Digital Reunion Wall...</div>;
  if (!reunion) return <div className="container">Reunion not found.</div>;

  const attendees = reunion.rsvps || [];

  return (
    <div className="container">
      <div className="mb-4">
        <Link to="/reunions" className="btn btn-outline btn-sm">
          <ArrowLeft size={14} /> Back to Reunion Hub
        </Link>
      </div>

      <div className="card mb-6 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="badge mb-2">Digital Reunion Wall</span>
            <h1 className="page-title">{reunion.title}</h1>
          </div>
          <span className="badge">{reunion.institution} · {reunion.batchYear}</span>
        </div>
        <div className="flex flex-wrap gap-4 body-6 text-[var(--text-secondary)]">
          <span className="flex items-center gap-1.5">
            <CalendarBlank size={15} /> {new Date(reunion.date).toLocaleDateString()} at {reunion.time}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin size={15} /> {reunion.location}
          </span>
          <span className="flex items-center gap-1.5">
            <Users size={15} /> {attendees.length} attendees
          </span>
        </div>
      </div>

      {toast && <div className="alert-success">{toast}</div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-5">
          <div className="card">
            <h3 className="title-3 mb-3">Share a Reunion Photo, Video, or Note</h3>
            <form onSubmit={handlePost} className="space-y-3">
              <textarea
                rows={3}
                placeholder="Share a favorite moment from the reunion..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
                />
                <input
                  type="url"
                  placeholder="Or paste photo/video URL..."
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                <PaperPlaneTilt size={14} /> Post to Reunion Wall
              </button>
            </form>
          </div>

          {posts.length === 0 ? (
            <div className="card text-center py-8 body-5 text-[var(--text-secondary)]">
              No memories posted on this reunion wall yet. Be the first attendee to share!
            </div>
          ) : (
            posts.map((post) => {
              const canDelete =
                post.author?._id === user._id ||
                reunion.organizer?._id === user._id ||
                user.role === 'super_admin' ||
                user.role === 'community_admin';
              return (
                <article key={post._id} className="card space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={post.author?.name} src={post.author?.avatar} size={38} />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <Link to={`/profile/${post.author?._id}`} className="title-4 hover:underline">
                            {post.author?.name}
                          </Link>
                          <VerifiedBadge status={post.author?.verificationStatus} />
                        </div>
                        <div className="caption-4 text-[var(--text-secondary)]">
                          {new Date(post.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(post._id)}
                        className="btn btn-outline btn-sm px-2"
                      >
                        <Trash size={14} />
                      </button>
                    )}
                  </div>

                  {post.caption && <p className="body-4">{post.caption}</p>}

                  {post.mediaUrl && post.mediaType === 'video' && (
                    <video
                      src={resolveMediaUrl(post.mediaUrl)}
                      controls
                      className="w-full max-h-96 rounded-xl border border-[var(--border-subtle)] bg-black"
                    />
                  )}
                  {post.mediaUrl && post.mediaType === 'image' && (
                    <img
                      src={resolveMediaUrl(post.mediaUrl)}
                      alt="Reunion memory"
                      className="w-full max-h-96 object-cover rounded-xl border border-[var(--border-subtle)]"
                    />
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                    {REACTIONS.map(({ key, label, icon: Icon }) => {
                      const count = (post.reactions || []).filter((r) => r.emoji === key).length;
                      const mine = (post.reactions || []).some(
                        (r) => r.emoji === key && (r.user === user._id || r.user?._id === user._id)
                      );
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleReact(post._id, key)}
                          className={`btn btn-sm ${mine ? 'btn-primary' : 'btn-outline'}`}
                          title={label}
                        >
                          <Icon size={14} weight={mine ? 'fill' : 'regular'} />
                          <span>{count}</span>
                        </button>
                      );
                    })}
                    <span className="caption-4 text-[var(--text-secondary)] ml-auto flex items-center gap-1">
                      <ChatCircle size={14} /> {(post.comments || []).length}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {(post.comments || []).map((c, idx) => (
                      <div key={idx} className="rounded-lg bg-[var(--bg-surface)] px-3 py-1.5 body-6">
                        <strong>{c.user?.name}:</strong> {c.text}
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Add a comment..."
                        value={commentText[post._id] || ''}
                        onChange={(e) => setCommentText({ ...commentText, [post._id]: e.target.value })}
                      />
                      <button
                        type="button"
                        onClick={() => handleComment(post._id)}
                        className="btn btn-primary btn-sm shrink-0"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="card h-fit space-y-3">
          <h3 className="title-3 flex items-center gap-2">
            <Users size={18} /> Attendee List ({attendees.length})
          </h3>
          <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
            {attendees.map((r, i) => (
              <div
                key={r.user?._id || i}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar name={r.user?.name} src={r.user?.avatar} size={32} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <Link to={`/profile/${r.user?._id}`} className="title-4 truncate hover:underline">
                        {r.user?.name}
                      </Link>
                      <VerifiedBadge status={r.user?.verificationStatus} />
                    </div>
                    <div className="caption-4 text-[var(--text-secondary)] truncate">
                      {r.user?.batchYear ? `Batch ${r.user.batchYear}` : r.user?.institution}
                    </div>
                  </div>
                </div>
                <span className="badge">{r.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
