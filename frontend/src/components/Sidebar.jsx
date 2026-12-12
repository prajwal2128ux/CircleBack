import { NavLink } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  CalendarBlank,
  ChalkboardTeacher,
  ChatCircle,
  Compass,
  GearSix,
  GlobeHemisphereWest,
  Heart,
  House,
  Image as ImageIcon,
  ImageSquare,
  PaperPlaneTilt,
  SealCheck,
  ShieldCheck,
  ShieldWarning,
  User,
  UserCheck,
  UsersThree,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';

export const SIDEBAR_GROUPS = [
  {
    title: 'Main',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: House },
      { to: '/batch-finder', label: 'Batch Finder', icon: Compass },
      { to: '/alumni-map', label: 'Alumni Map', icon: GlobeHemisphereWest },
      { to: '/connections', label: 'Network and requests', icon: UserCheck },
    ],
  },
  {
    title: 'Reconnect',
    items: [
      { to: '/memories', label: 'Memory Lane', icon: ImageIcon },
      { to: '/then-and-now', label: 'Then & Now', icon: ImageSquare },
      { to: '/communities', label: 'Community Hub', icon: UsersThree },
      { to: '/messages', label: 'Messages', icon: ChatCircle },
    ],
  },
  {
    title: 'Events and careers',
    items: [
      { to: '/mentorship', label: 'Mentorship Hub', icon: ChalkboardTeacher },
      { to: '/opportunities', label: 'Opportunity Circle', icon: Briefcase },
      { to: '/reunions', label: 'Reunion Hub', icon: CalendarBlank },
      { to: '/trips', label: 'Trip Together', icon: PaperPlaneTilt },
      { to: '/volunteer', label: 'Volunteer Connect', icon: Heart },
    ],
  },
  {
    title: 'Account',
    items: [
      { to: '/profile', label: 'My profile', icon: User },
      { to: '/verification', label: 'Verification', icon: SealCheck },
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/settings', label: 'Settings', icon: GearSix },
    ],
  },
];

export default function Sidebar() {
  const { user } = useAuth();

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-6 min-h-[calc(100vh-4rem)] sticky top-16 self-start">
      <div className="space-y-6">
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="px-3 pb-2 caption-4 text-[var(--text-secondary)]">
              {group.title}
            </div>
            <div className="space-y-1">
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 title-4 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    }`
                  }
                >
                  <Icon size={17} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}

        {(user?.role === 'community_admin' || user?.role === 'super_admin') && (
          <div>
            <div className="px-3 pb-2 caption-4 text-[#9B9B9B]">
              Administration
            </div>
            <div className="space-y-1">
              <NavLink
                to="/community-admin"
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 title-4 transition-colors duration-300 ${
                    isActive
                      ? 'bg-white text-black'
                      : 'text-[#9B9B9B] hover:bg-[#272727] hover:text-white'
                  }`
                }
              >
                <ShieldCheck size={17} />
                <span>Community admin</span>
              </NavLink>

              {user?.role === 'super_admin' && (
                <NavLink
                  to="/super-admin"
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 title-4 transition-colors duration-300 ${
                      isActive
                        ? 'bg-white text-black'
                        : 'text-[#9B9B9B] hover:bg-[#272727] hover:text-white'
                    }`
                  }
                >
                  <ShieldWarning size={17} />
                  <span>Super admin</span>
                </NavLink>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
