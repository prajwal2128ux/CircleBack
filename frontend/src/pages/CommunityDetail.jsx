import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, Send, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';

export default function CommunityDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [community, setCommunity] = useState(null);
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState('');
  const [commentText, setCommentText] = useState({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest(`/communities/${id}`);
      setCommunity(data.community);
      setPosts(data.posts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  if (loading) return <div className="container">Loading community...</div>;
  if (!community) return <div className="container alert-error">Community not found</div>;

  const isMember = community.members.some((m) => m._id === user._id);
  const isAdmin = community.admin._id === user._id || user.role === 'super_admin';

  const handleJoin = async () => {
    await apiRequest(`/communities/${id}/join`, { method: 'PUT' });
    load();
  };

  const handlePost = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    const created = await apiRequest(`/communities/${id}/posts`, { method: 'POST', body: { content } });
    setPosts([created, ...posts]);
    setContent('');
  };

  const handleLike = async (postId) => {
    const res = await apiRequest(`/communities/posts/${postId}/like`, { method: 'PUT' });
    setPosts(posts.map((p) => (p._id === postId ? { ...p, likes: res.likes } : p)));
  };

  const handleComment = async (e, postId) => {
    e.preventDefault();
    const text = commentText[postId];
    if (!text?.trim()) return;
    const updated = await apiRequest(`/communities/posts/${postId}/comment`, { method: 'POST', body: { text } });
    setPosts(posts.map((p) => (p._id === postId ? updated : p)));
    setCommentText({ ...commentText, [postId]: '' });
  };

  const handleDeletePost = async (postId) => {
    await apiRequest(`/communities/posts/${postId}`, { method: 'DELETE' });
    setPosts(posts.filter((p) => p._id !== postId));
  };

  return (
    <div className="container fade-in">
      <Link to="/communities" className="btn btn-ghost btn-sm" style={{ marginBottom: 14 }}>
        <ArrowLeft size={16} /> Back to Communities
      </Link>

      <div className="card glass-elevated" style={{ marginBottom: 20, borderColor: 'rgba(200,255,50,0.28)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <div>
            <span className="badge" style={{ marginBottom: 8 }}>
              {community.category} • {community.batchRange}
            </span>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: '#fff' }}>{community.name}</h1>
            <p style={{ color: '#C8FF32', fontSize: 14, fontWeight: 600 }}>{community.institution}</p>
            <p style={{ color: '#A0A5A0', fontSize: 14, marginTop: 8, maxWidth: 680 }}>{community.description}</p>
          </div>
          <button className={isMember ? 'btn btn-outline' : 'btn btn-primary'} onClick={handleJoin}>
            {isMember ? 'Joined (Leave)' : 'Join Community'}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }} className="comm-layout">
        <div style={{ display: 'grid', gap: 16 }}>
          {isMember && (
            <form onSubmit={handlePost} className="card" style={{ display: 'grid', gap: 10 }}>
              <textarea
                className="textarea"
                rows={3}
                placeholder="Share an update, question, or announcement with your group..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
              <button className="btn btn-primary btn-sm" style={{ justifySelf: 'end' }} type="submit">
                <Send size={14} /> Post Update
              </button>
            </form>
          )}

          {posts.length === 0 ? (
            <div className="card" style={{ color: 'var(--text-muted)' }}>No posts yet in this community.</div>
          ) : (
            posts.map((p) => (
              <div key={p._id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar src={p.author.avatar} name={p.author.name} size={38} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{p.author.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.author.headline}</div>
                    </div>
                  </div>
                  {(p.author._id === user._id || isAdmin) && (
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDeletePost(p._id)}>
                      <Trash2 size={15} color="var(--danger)" />
                    </button>
                  )}
                </div>
                <p style={{ fontSize: 14, marginBottom: 12 }}>{p.content}</p>
                <div style={{ display: 'flex', gap: 12, paddingTop: 8, borderTop: '1px solid var(--border)', marginBottom: 10 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleLike(p._id)}>
                    <Heart size={15} /> {p.likes.length}
                  </button>
                </div>
                {p.comments.map((c, i) => (
                  <div key={i} style={{ background: 'var(--navy-50)', padding: '6px 10px', borderRadius: 6, fontSize: 13, marginBottom: 6 }}>
                    <strong>{c.user?.name}: </strong>{c.text}
                  </div>
                ))}
                {isMember && (
                  <form onSubmit={(e) => handleComment(e, p._id)} style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="input"
                      placeholder="Reply..."
                      value={commentText[p._id] || ''}
                      onChange={(e) => setCommentText({ ...commentText, [p._id]: e.target.value })}
                    />
                    <button className="btn btn-outline btn-sm" type="submit">Reply</button>
                  </form>
                )}
              </div>
            ))
          )}
        </div>

        <div className="card" style={{ alignSelf: 'start' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--navy-900)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={16} /> Members ({community.members.length})
          </h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {community.members.map((m) => (
              <Link key={m._id} to={`/profile/${m._id}`} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Avatar src={m.avatar} name={m.name} size={34} />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{m.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {m._id === community.admin._id ? 'Community Admin' : m.batchYear ? `Batch ${m.batchYear}` : 'Member'}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 820px) {
          .comm-layout { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
