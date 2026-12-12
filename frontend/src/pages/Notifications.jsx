import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import { getSocket } from '../api/socket';
import Avatar from '../components/Avatar';

export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const sock = getSocket();
    const onNew = (notif) => {
      if (!notif) return;
      setNotifications((prev) => [notif, ...prev.filter((n) => n._id !== notif._id)]);
      setUnreadCount((c) => c + 1);
    };
    sock?.on('notification:new', onNew);
    return () => {
      sock?.off('notification:new', onNew);
    };
  }, []);

  const markAll = async () => {
    await apiRequest('/notifications/read-all', { method: 'PUT' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    window.dispatchEvent(new Event('notifications:updated'));
  };

  const markOneRead = async (e, id) => {
    e.stopPropagation();
    await apiRequest(`/notifications/${id}/read`, { method: 'PUT' });
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    window.dispatchEvent(new Event('notifications:updated'));
  };

  const handleClick = async (n) => {
    if (!n.isRead) {
      await apiRequest(`/notifications/${n._id}/read`, { method: 'PUT' });
      setNotifications((prev) => prev.map((item) => (item._id === n._id ? { ...item, isRead: true } : item)));
      setUnreadCount((c) => Math.max(0, c - 1));
      window.dispatchEvent(new Event('notifications:updated'));
    }
    if (n.link) navigate(n.link);
  };

  return (
    <div className="container fade-in" style={{ maxWidth: 820 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            Notifications
            {unreadCount > 0 && <span className="badge badge-success">{unreadCount} unread</span>}
          </h1>
          <p className="page-subtitle">
            Real-time updates on connections, likes, comments, messages, and profile activity
          </p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={markAll} disabled={unreadCount === 0}>
          <CheckCheck size={16} /> Mark All Read
        </button>
      </div>

      {loading ? (
        <div className="card">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <Bell size={28} style={{ marginBottom: 8, opacity: 0.5 }} />
          <div>You are all caught up!</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => handleClick(n)}
              className="card card-hover"
              style={{
                cursor: 'pointer',
                borderColor: n.isRead ? 'var(--border-subtle)' : '#5865F2',
                background: n.isRead ? 'var(--bg-card)' : 'var(--bg-elevated)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  src={n.sender?.avatar}
                  name={n.sender?.name || 'CircleBack'}
                  size={40}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!n.isRead && (
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full bg-indigo-500 shrink-0"
                        title="Unread"
                      />
                    )}
                    <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--navy-900)' }}>
                      {n.title}
                    </span>
                    {n.sender?.name && (
                      <span className="caption-4 text-[var(--text-secondary)]">
                        from {n.sender.name}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                    {n.message}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {new Date(n.createdAt).toLocaleString()}
                </span>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={(e) => markOneRead(e, n._id)}
                    className="btn btn-outline btn-sm px-2"
                    title="Mark as read"
                  >
                    <Check size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
