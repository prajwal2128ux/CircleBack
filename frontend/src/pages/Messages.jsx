import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';

export default function Messages() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialPartnerId = searchParams.get('user');

  const [conversations, setConversations] = useState([]);
  const [connections, setConnections] = useState([]);
  const [activePartner, setActivePartner] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');

  const loadConversations = async () => {
    const [convs, conns] = await Promise.all([
      apiRequest('/messages/conversations'),
      apiRequest('/connections'),
    ]);
    setConversations(convs);
    setConnections(conns.accepted.map((c) => c.user));

    if (initialPartnerId && !activePartner) {
      const found = convs.find((c) => c.user._id === initialPartnerId)?.user;
      if (found) setActivePartner(found);
      else {
        try {
          const u = await apiRequest(`/users/${initialPartnerId}`);
          setActivePartner(u);
        } catch {
          // ignore
        }
      }
    } else if (!activePartner && convs.length > 0) {
      setActivePartner(convs[0].user);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const loadMessages = async (partnerId) => {
    if (!partnerId) return;
    const msgs = await apiRequest(`/messages/${partnerId}`);
    setMessages(msgs);
  };

  useEffect(() => {
    if (!activePartner) return;
    loadMessages(activePartner._id);
    const timer = setInterval(() => loadMessages(activePartner._id), 4000);
    return () => clearInterval(timer);
  }, [activePartner?._id]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activePartner) return;
    const sent = await apiRequest(`/messages/${activePartner._id}`, {
      method: 'POST',
      body: { text },
    });
    setMessages([...messages, sent]);
    setText('');
    loadConversations();
  };

  return (
    <div className="container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Private Messaging</h1>
          <p className="page-subtitle">Direct conversations with your alumni network</p>
        </div>
      </div>

      <div className="card msg-grid" style={{ padding: 0, overflow: 'hidden', display: 'grid', gridTemplateColumns: '300px 1fr', minHeight: 520 }}>
        <div style={{ borderRight: '1px solid var(--border-subtle)', background: 'var(--bg-surface)', padding: 14, overflowY: 'auto', overflowX: 'hidden', minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>RECENT CHATS</div>
          {conversations.length === 0 && <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>No chats yet.</p>}
          <div style={{ display: 'grid', gap: 6, marginBottom: 18 }}>
            {conversations.map((c) => (
              <button
                key={c.user._id}
                onClick={() => setActivePartner(c.user)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: 10,
                  width: '100%',
                  minWidth: 0,
                  borderRadius: 12,
                  border: '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  background: activePartner?._id === c.user._id ? 'var(--btn-primary-bg)' : 'var(--bg-card)',
                  color: activePartner?._id === c.user._id ? 'var(--btn-primary-text)' : 'var(--text-primary)',
                }}
              >
                <Avatar src={c.user.avatar} name={c.user.name} size={38} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{c.user.name}</div>
                  <div style={{ fontSize: 11, opacity: 0.75, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {c.lastMessage}
                  </div>
                </div>
                {c.unreadCount > 0 && <span className="badge badge-danger">{c.unreadCount}</span>}
              </button>
            ))}
          </div>

          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--navy-800)', marginBottom: 8 }}>CONNECTIONS</div>
          <div style={{ display: 'grid', gap: 6 }}>
            {connections.map((conn) => (
              <button
                key={conn._id}
                onClick={() => setActivePartner(conn)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 10px',
                  borderRadius: 12,
                  width: '100%',
                  minWidth: 0,
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Avatar src={conn.avatar} name={conn.name} size={28} />
                <span style={{ fontSize: 13, fontWeight: 600 }}>{conn.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', height: 540 }}>
          {activePartner ? (
            <>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-surface)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <Avatar src={activePartner.avatar} name={activePartner.name} size={40} />
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{activePartner.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {activePartner.headline || activePartner.institution}
                  </div>
                </div>
              </div>

              <div style={{ flex: 1, padding: 18, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--bg-black)' }}>
                {messages.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', fontSize: 14, textAlign: 'center', marginTop: 40 }}>
                    Say hello to {activePartner.name}.
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.sender === user._id;
                    return (
                      <div
                        key={m._id}
                        style={{
                          alignSelf: isMine ? 'flex-end' : 'flex-start',
                          maxWidth: '72%',
                          padding: '10px 14px',
                          borderRadius: 12,
                          background: isMine ? 'var(--btn-primary-bg)' : 'var(--bg-card)',
                          color: isMine ? 'var(--btn-primary-text)' : 'var(--text-primary)',
                          border: isMine ? 'none' : '1px solid var(--border-subtle)',
                          fontSize: 14,
                        }}
                      >
                        <div>{m.text}</div>
                        <div style={{ fontSize: 10, opacity: 0.7, marginTop: 4, textAlign: 'right' }}>
                          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} style={{ padding: 14, borderTop: '1px solid var(--border)', display: 'flex', gap: 10 }}>
                <input
                  className="input"
                  placeholder={`Message ${activePartner.name}...`}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <button className="btn btn-primary" type="submit">
                  <Send size={16} /> Send
                </button>
              </form>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
              Select a connection or conversation to start messaging.
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .msg-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
