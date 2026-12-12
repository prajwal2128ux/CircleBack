import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, MessageSquare, Trash2, UserCheck, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import Avatar from '../components/Avatar';

export default function Connections() {
  const navigate = useNavigate();
  const [data, setData] = useState({ accepted: [], incoming: [], outgoing: [] });
  const [tab, setTab] = useState('accepted');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const loadConnections = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/connections');
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConnections();
  }, []);

  const accept = async (id) => {
    await apiRequest(`/connections/${id}/accept`, { method: 'PUT' });
    setMsg('Connection accepted!');
    loadConnections();
  };

  const decline = async (id) => {
    await apiRequest(`/connections/${id}/decline`, { method: 'PUT' });
    setMsg('Request declined.');
    loadConnections();
  };

  const remove = async (id) => {
    await apiRequest(`/connections/${id}`, { method: 'DELETE' });
    setMsg('Connection removed.');
    loadConnections();
  };

  return (
    <div className="container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Network</h1>
          <p className="page-subtitle">Manage your alumni connections and friend requests</p>
        </div>
        <Link to="/batch-finder" className="btn btn-primary">
          Find More Alumni
        </Link>
      </div>

      {msg && <div className="alert-success">{msg}</div>}

      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <button className={`btn ${tab === 'accepted' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('accepted')}>
          Connections ({data.accepted.length})
        </button>
        <button className={`btn ${tab === 'incoming' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('incoming')}>
          Incoming Requests ({data.incoming.length})
        </button>
        <button className={`btn ${tab === 'outgoing' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('outgoing')}>
          Sent Requests ({data.outgoing.length})
        </button>
      </div>

      {loading ? (
        <div className="card">Loading connections...</div>
      ) : (
        <div className="grid-2">
          {tab === 'accepted' &&
            (data.accepted.length === 0 ? (
              <div className="card">No connections yet. Visit Batch Finder to connect!</div>
            ) : (
              data.accepted.map((c) => (
                <div key={c.connectionId} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar src={c.user.avatar} name={c.user.name} size={50} />
                    <div>
                      <Link to={`/profile/${c.user._id}`} style={{ fontWeight: 700, color: 'var(--navy-900)' }}>
                        {c.user.name}
                      </Link>
                      <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        {c.user.headline || `${c.user.institution} ${c.user.batchYear}`}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-outline btn-sm" onClick={() => navigate(`/messages?user=${c.user._id}`)}>
                      <MessageSquare size={14} /> Message
                    </button>
                    <button className="btn btn-danger btn-sm" title="Remove connection" onClick={() => remove(c.connectionId)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            ))}

          {tab === 'incoming' &&
            (data.incoming.length === 0 ? (
              <div className="card">No pending incoming requests.</div>
            ) : (
              data.incoming.map((c) => (
                <div key={c.connectionId} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar src={c.user.avatar} name={c.user.name} size={50} />
                    <div>
                      <Link to={`/profile/${c.user._id}`} style={{ fontWeight: 700, color: 'var(--navy-900)' }}>
                        {c.user.name}
                      </Link>
                      <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        {c.user.institution} {c.user.batchYear}
                      </p>
                      {c.note && <p style={{ fontSize: 12, fontStyle: 'italic', marginTop: 4 }}>"{c.note}"</p>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-primary btn-sm" onClick={() => accept(c.connectionId)}>
                      <Check size={14} /> Accept
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => decline(c.connectionId)}>
                      <X size={14} /> Decline
                    </button>
                  </div>
                </div>
              ))
            ))}

          {tab === 'outgoing' &&
            (data.outgoing.length === 0 ? (
              <div className="card">No outgoing requests.</div>
            ) : (
              data.outgoing.map((c) => (
                <div key={c.connectionId} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar src={c.user.avatar} name={c.user.name} size={50} />
                    <div>
                      <Link to={`/profile/${c.user._id}`} style={{ fontWeight: 700, color: 'var(--navy-900)' }}>
                        {c.user.name}
                      </Link>
                      <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        <UserCheck size={12} style={{ verticalAlign: 'middle' }} /> Request Sent
                      </p>
                    </div>
                  </div>
                  <button className="btn btn-outline btn-sm" onClick={() => remove(c.connectionId)}>
                    Cancel
                  </button>
                </div>
              ))
            ))}
        </div>
      )}
    </div>
  );
}
