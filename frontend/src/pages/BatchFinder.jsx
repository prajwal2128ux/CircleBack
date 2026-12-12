import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Briefcase, GraduationCap, MapPin, MessageSquare, Search, UserCheck, UserPlus } from 'lucide-react';
import { apiRequest } from '../api/client';
import Avatar from '../components/Avatar';
import VerifiedBadge from '../components/VerifiedBadge';

export default function BatchFinder() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ q: initialQ, institution: '', batchYear: '', department: '', location: '' });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  const fetchUsers = async (customFilters = filters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(customFilters).forEach(([k, v]) => {
        if (v.trim()) params.append(k, v.trim());
      });
      const data = await apiRequest(`/users?${params.toString()}`);
      setUsers(data);
    } catch (e) {
      setFeedback(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const next = { ...filters, q: initialQ };
    setFilters(next);
    fetchUsers(next);
  }, [initialQ]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchUsers(filters);
  };

  const handleReset = () => {
    const empty = { q: '', institution: '', batchYear: '', department: '', location: '' };
    setFilters(empty);
    fetchUsers(empty);
  };

  const handleConnect = async (userId) => {
    try {
      await apiRequest(`/connections/request/${userId}`, { method: 'POST', body: {} });
      setFeedback('Connection request sent!');
      fetchUsers();
    } catch (e) {
      setFeedback(e.message);
    }
  };

  const handleAccept = async (connectionId) => {
    try {
      await apiRequest(`/connections/${connectionId}/accept`, { method: 'PUT' });
      setFeedback('Connection accepted!');
      fetchUsers();
    } catch (e) {
      setFeedback(e.message);
    }
  };

  return (
    <div className="container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Batch Finder</h1>
          <p className="page-subtitle">Discover school friends, college batchmates, and alumni worldwide</p>
        </div>
      </div>

      {feedback && <div className="alert-success">{feedback}</div>}

      <form onSubmit={handleSearch} className="card" style={{ marginBottom: 22 }}>
        <div className="grid-4" style={{ marginBottom: 12 }}>
          <input
            className="input"
            placeholder="Search name, company, role..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
          <input
            className="input"
            placeholder="School / College..."
            value={filters.institution}
            onChange={(e) => setFilters({ ...filters, institution: e.target.value })}
          />
          <input
            className="input"
            placeholder="Batch Year (e.g. 2018)"
            value={filters.batchYear}
            onChange={(e) => setFilters({ ...filters, batchYear: e.target.value })}
          />
          <input
            className="input"
            placeholder="City / Country"
            value={filters.location}
            onChange={(e) => setFilters({ ...filters, location: e.target.value })}
          />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" type="submit">
            <Search size={16} /> Search Alumni
          </button>
          <button className="btn btn-ghost" type="button" onClick={handleReset}>
            Reset
          </button>
        </div>
      </form>

      {loading ? (
        <div className="card">Searching alumni directory...</div>
      ) : users.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          No alumni matched your filters. Try broadening your search.
        </div>
      ) : (
        <div className="grid-3">
          {users.map((u) => (
            <div key={u._id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <Avatar src={u.avatar} name={u.name} size={52} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Link to={`/profile/${u._id}`} style={{ fontWeight: 700, fontSize: 16, color: 'var(--navy-900)' }}>
                        {u.name}
                      </Link>
                      <VerifiedBadge status={u.verificationStatus} />
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      {u.jobTitle || 'Alumni'} {u.company ? `• ${u.company}` : ''}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'grid', gap: 6, fontSize: 13, color: 'var(--text-muted)' }}>
                  {u.institution && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <GraduationCap size={14} color="var(--navy-700)" />
                      {u.institution} {u.batchYear ? `'${u.batchYear.slice(-2)}` : ''}
                    </span>
                  )}
                  {u.department && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Briefcase size={14} color="var(--navy-700)" />
                      {u.department}
                    </span>
                  )}
                  {u.location && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={14} color="var(--navy-700)" />
                      {u.location}
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                {!u.connection || u.connection.status === 'declined' ? (
                  <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => handleConnect(u._id)}>
                    <UserPlus size={14} /> Connect
                  </button>
                ) : u.connection.status === 'accepted' ? (
                  <span className="badge badge-success" style={{ flex: 1, justifyContent: 'center' }}>
                    <UserCheck size={14} /> Connected
                  </span>
                ) : u.connection.direction === 'incoming' ? (
                  <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => handleAccept(u.connection.connectionId)}>
                    Accept Request
                  </button>
                ) : (
                  <span className="badge badge-warning" style={{ flex: 1, justifyContent: 'center' }}>
                    Pending
                  </span>
                )}

                <button className="btn btn-outline btn-sm" onClick={() => navigate(`/messages?user=${u._id}`)}>
                  <MessageSquare size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
