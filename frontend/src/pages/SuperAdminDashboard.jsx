import { useEffect, useState } from 'react';
import { ShieldAlert, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import VerificationQueuePanel from '../components/VerificationQueuePanel';

export default function SuperAdminDashboard() {
  const { user: currentUser } = useAuth();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('users');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/dashboard/super-admin');
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const changeRole = async (id, role) => {
    await apiRequest(`/dashboard/super-admin/users/${id}/role`, { method: 'PUT', body: { role } });
    setMsg('User role updated.');
    load();
  };

  const toggleActive = async (id) => {
    await apiRequest(`/dashboard/super-admin/users/${id}/toggle-active`, { method: 'PUT' });
    setMsg('User status updated.');
    load();
  };

  const deleteUser = async (id) => {
    if (!confirm('Delete this user permanently?')) return;
    await apiRequest(`/dashboard/super-admin/users/${id}`, { method: 'DELETE' });
    setMsg('User deleted.');
    load();
  };

  const deleteContent = async (endpoint) => {
    await apiRequest(endpoint, { method: 'DELETE' });
    setMsg('Content removed.');
    load();
  };

  if (loading) return <div className="container">Loading Super Admin Console...</div>;

  return (
    <div className="container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldAlert size={26} color="var(--navy-800)" /> Super Admin Console
          </h1>
          <p className="page-subtitle">Platform-wide governance, user roles, and content moderation</p>
        </div>
      </div>

      {msg && <div className="alert-success">{msg}</div>}

      <div className="grid-4" style={{ marginBottom: 22 }}>
        <div className="card">
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>TOTAL USERS</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--navy-900)' }}>{data.stats.totalUsers}</div>
          <div style={{ fontSize: 12, color: 'var(--success)' }}>{data.stats.activeUsers} active</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>COMMUNITIES</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--navy-900)' }}>{data.stats.totalCommunities}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>MEMORIES & JOBS</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--navy-900)' }}>
            {data.stats.totalMemories} / {data.stats.totalOpportunities}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>EVENTS • TRIPS • VOLUNTEER</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--navy-900)', marginTop: 4 }}>
            {data.stats.totalReunions} • {data.stats.totalTrips} • {data.stats.totalVolunteers}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <button className={`btn ${tab === 'users' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('users')}>
          Users ({data.users.length})
        </button>
        <button className={`btn ${tab === 'communities' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('communities')}>
          Communities ({data.communities.length})
        </button>
        <button className={`btn ${tab === 'memories' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('memories')}>
          Memories ({data.memories.length})
        </button>
        <button className={`btn ${tab === 'opportunities' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('opportunities')}>
          Opportunities ({data.opportunities.length})
        </button>
        <button className={`btn ${tab === 'verification' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('verification')}>
          Verifications
        </button>
      </div>

      {tab === 'users' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border)', color: 'var(--navy-900)' }}>
                <th style={{ padding: '10px 8px' }}>Name</th>
                <th style={{ padding: '10px 8px' }}>Email</th>
                <th style={{ padding: '10px 8px' }}>Institution</th>
                <th style={{ padding: '10px 8px' }}>Role</th>
                <th style={{ padding: '10px 8px' }}>Status</th>
                <th style={{ padding: '10px 8px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u._id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '10px 8px', fontWeight: 600 }}>{u.name}</td>
                  <td style={{ padding: '10px 8px', color: 'var(--text-muted)' }}>{u.email}</td>
                  <td style={{ padding: '10px 8px' }}>{u.institution || '—'}</td>
                  <td style={{ padding: '10px 8px' }}>
                    <select
                      className="select"
                      style={{ padding: '4px 8px', width: 150 }}
                      value={u.role}
                      disabled={u._id === currentUser._id}
                      onChange={(e) => changeRole(u._id, e.target.value)}
                    >
                      <option value="user">user</option>
                      <option value="community_admin">community_admin</option>
                      <option value="super_admin">super_admin</option>
                    </select>
                  </td>
                  <td style={{ padding: '10px 8px' }}>
                    <span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td style={{ padding: '10px 8px', display: 'flex', gap: 6 }}>
                    {u._id !== currentUser._id && (
                      <>
                        <button className="btn btn-outline btn-sm" onClick={() => toggleActive(u._id)}>
                          {u.isActive ? 'Suspend' : 'Activate'}
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteUser(u._id)}>
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'communities' && (
        <div className="grid-2">
          {data.communities.map((c) => (
            <div key={c._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700 }}>{c.name}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{c.institution} • Admin: {c.admin?.name}</div>
              </div>
              <button className="btn btn-danger btn-sm" onClick={() => deleteContent(`/communities/${c._id}`)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'memories' && (
        <div className="grid-2">
          {data.memories.map((m) => (
            <div key={m._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700 }}>{m.title}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>By {m.author?.name} • {m.institution}</div>
              </div>
              <button className="btn btn-danger btn-sm" onClick={() => deleteContent(`/memories/${m._id}`)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'opportunities' && (
        <div className="grid-2">
          {data.opportunities.map((o) => (
            <div key={o._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700 }}>{o.title}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{o.company} • Posted by {o.postedBy?.name}</div>
              </div>
              <button className="btn btn-danger btn-sm" onClick={() => deleteContent(`/opportunities/${o._id}`)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'verification' && <VerificationQueuePanel onUpdated={load} />}
    </div>
  );
}
