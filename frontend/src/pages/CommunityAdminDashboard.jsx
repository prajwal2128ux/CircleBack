import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import VerificationQueuePanel from '../components/VerificationQueuePanel';

export default function CommunityAdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/dashboard/community-admin');
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDeletePost = async (postId) => {
    await apiRequest(`/communities/posts/${postId}`, { method: 'DELETE' });
    setMsg('Post removed.');
    load();
  };

  const handleRemoveMember = async (communityId, userId) => {
    await apiRequest(`/communities/${communityId}/members/${userId}`, { method: 'DELETE' });
    setMsg('Member removed from community.');
    load();
  };

  if (loading) return <div className="container">Loading Community Admin Dashboard...</div>;

  return (
    <div className="container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={26} color="var(--navy-700)" /> Community Admin Dashboard
          </h1>
          <p className="page-subtitle">Manage your alumni chapters, members, posts, and reunions</p>
        </div>
        <Link to="/communities" className="btn btn-primary btn-sm">
          Manage Communities
        </Link>
      </div>

      {msg && <div className="alert-success">{msg}</div>}

      <div className="grid-4" style={{ marginBottom: 22 }}>
        <div className="card">
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>MANAGED COMMUNITIES</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--navy-900)' }}>{data.stats.totalCommunities}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>TOTAL MEMBERS</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--navy-900)' }}>{data.stats.totalMembers}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>RECENT POSTS</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--navy-900)' }}>{data.stats.totalPosts}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>ORGANIZED REUNIONS</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--navy-900)' }}>{data.stats.totalReunions}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ fontSize: 17, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 14 }}>Your Communities & Members</h3>
          <div style={{ display: 'grid', gap: 14 }}>
            {data.communities.map((c) => (
              <div key={c._id} style={{ padding: 14, borderRadius: 10, border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <Link to={`/communities/${c._id}`} style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{c.name}</Link>
                  <span className="badge"><Users size={12} /> {c.members.length}</span>
                </div>
                <div style={{ display: 'grid', gap: 6 }}>
                  {c.members.map((m) => (
                    <div key={m._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                      <span>{m.name} ({m.batchYear || 'Alumni'})</span>
                      {m._id !== c.admin?._id && (
                        <button className="btn btn-danger btn-sm" style={{ padding: '2px 8px', fontSize: 11 }} onClick={() => handleRemoveMember(c._id, m._id)}>
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 17, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 14 }}>Moderate Community Posts</h3>
          {data.posts.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No posts to moderate.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {data.posts.map((p) => (
                <div key={p._id} style={{ padding: 12, borderRadius: 8, background: 'var(--navy-50)', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--navy-700)' }}>
                      {p.community?.name} • {p.author?.name}
                    </div>
                    <div style={{ fontSize: 13, marginTop: 4 }}>{p.content}</div>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleDeletePost(p._id)}>
                    <Trash2 size={15} color="var(--danger)" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ marginTop: 22 }}>
        <VerificationQueuePanel />
      </div>
    </div>
  );
}
