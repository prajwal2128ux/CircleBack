import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  GearSix,
  List,
  MagnifyingGlass,
  ShieldCheck,
  SignOut,
  X,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { disconnectSocket, getSocket } from '../api/socket';
import Avatar from './Avatar';
import ThemeToggle from './ThemeToggle';
import { SIDEBAR_GROUPS } from './Sidebar';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');

  useEffect(() => {
    if (!user) return;
    let active = true;
    const fetchUnread = async () => {
      try {
        const data = await apiRequest('/notifications');
        if (active) setUnread(data.unreadCount || 0);
      } catch {
        // ignore polling errors
      }
    };
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);

    const sock = getSocket();
    const onNewNotification = () => {
      setUnread((prev) => prev + 1);
    };
    const onSyncUnread = () => {
      fetchUnread();
    };

    sock?.on('notification:new', onNewNotification);
    window.addEventListener('notifications:updated', onSyncUnread);

    return () => {
      active = false;
      clearInterval(timer);
      sock?.off('notification:new', onNewNotification);
      window.removeEventListener('notifications:updated', onSyncUnread);
    };
  }, [user]);

  if (!user) return null;

  const handleLogout = () => {
    disconnectSocket();
    logout();
    navigate('/login');
  };

  const handleQuickSearch = (e) => {
    e.preventDefault();
    navigate(`/batch-finder${quickQuery.trim() ? `?q=${encodeURIComponent(quickQuery.trim())}` : ''}`);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 lg:px-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex lg:hidden items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] p-2 text-[var(--text-primary)]"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={18} /> : <List size={18} />}
          </button>

          <Link to="/dashboard" className="flex items-center gap-2 shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] caption-3 text-[var(--text-primary)]">
              CB
            </span>
            <span className="title-4 text-[var(--text-primary)]">CircleBack</span>
          </Link>

          <form onSubmit={handleQuickSearch} className="hidden md:flex items-center relative ml-2">
            <MagnifyingGlass size={15} className="pointer-events-none absolute left-3 text-[var(--text-secondary)]" />
            <input
              type="text"
              placeholder="Search alumni, batches, or schools"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              className="w-64 lg:w-80 rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] py-2 pl-9 pr-3 body-6 text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--text-primary)] focus:outline-none transition-colors duration-300"
            />
          </form>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          {(user.role === 'community_admin' || user.role === 'super_admin') && (
            <Link
              to={user.role === 'super_admin' ? '/super-admin' : '/community-admin'}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#313131] bg-[#272727] px-3 py-2 caption-3 text-white hover:bg-[#313131] transition-colors duration-300"
            >
              <ShieldCheck size={14} />
              <span>{user.role === 'super_admin' ? 'Super admin' : 'Admin console'}</span>
            </Link>
          )}

          <Link
            to="/notifications"
            title="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#9B9B9B] hover:bg-[#272727] hover:text-white transition-colors duration-300"
          >
            <Bell size={18} />
            {unread > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-semibold text-black">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Link>

          <Link
            to="/settings"
            title="Settings"
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-lg text-[#9B9B9B] hover:bg-[#272727] hover:text-white transition-colors duration-300"
          >
            <GearSix size={18} />
          </Link>

          <Link
            to="/profile"
            className="flex items-center gap-2 rounded-lg border border-[#313131] bg-[#1F1F1F] py-1 pl-1.5 pr-3 hover:border-[#9B9B9B] transition-colors duration-300"
          >
            <Avatar src={user.avatar} name={user.name} size={28} />
            <span className="hidden sm:inline caption-3 text-white">
              {user.name.split(' ')[0]}
            </span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9B9B9B] hover:bg-[#2A1818] hover:text-[#FCA5A5] transition-colors duration-300"
          >
            <SignOut size={18} />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-x-0 top-16 bottom-0 z-40 border-t border-[#272727] bg-[#000000]/95 backdrop-blur-xl px-4 py-4 overflow-y-auto">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.title} className="mb-4">
              <div className="px-2 pb-2 caption-3 text-[#9B9B9B]">
                {group.title}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-lg px-3 py-2 caption-1 transition-colors duration-300 ${
                        isActive
                          ? 'bg-white text-black'
                          : 'bg-[#1F1F1F] border border-[#272727] text-[#9B9B9B] hover:text-white'
                      }`
                    }
                  >
                    <Icon size={16} />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </header>
  );
}
