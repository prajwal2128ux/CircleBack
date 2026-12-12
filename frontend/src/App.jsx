
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import Antigravity from '@/components/ui/Antigravity';
import TargetCursor from '@/components/ui/TargetCursor';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';
import UserDashboard from './pages/UserDashboard';
import CommunityAdminDashboard from './pages/CommunityAdminDashboard';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import BatchFinder from './pages/BatchFinder';
import Connections from './pages/Connections';
import MemoryLane from './pages/MemoryLane';
import Communities from './pages/Communities';
import CommunityDetail from './pages/CommunityDetail';
import Messages from './pages/Messages';
import Opportunities from './pages/Opportunities';
import Reunions from './pages/Reunions';
import Trips from './pages/Trips';
import Volunteer from './pages/Volunteer';
import Notifications from './pages/Notifications';
import AlumniMap from './pages/AlumniMap';
import Mentorship from './pages/Mentorship';
import ThenAndNow from './pages/ThenAndNow';
import ReunionWall from './pages/ReunionWall';
import Verification from './pages/Verification';

function RootRoute() {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (!user) {
    return <Landing />;
  }

  if (user?.role === 'super_admin') {
    return <Navigate to="/super-admin" replace />;
  }

  if (user?.role === 'community_admin') {
    return <Navigate to="/community-admin" replace />;
  }

  return <Navigate to="/dashboard" replace />;
}

function AuthenticatedPage({ children, roles }) {
  return (
    <ProtectedRoute roles={roles}>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

function AntigravityBackground() {
  const { theme } = useTheme();

  return (
    <div className="fixed inset-0 pointer-events-none z-0" aria-hidden="true">
      <Antigravity
        colors={['#5227FF', '#FF9FFC', '#B497CF']}
        count={1500}
        magnetRadius={9}
        ringRadius={7}
        particleSize={0.9}
        autoAnimate
        lightMode={theme === 'light'}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <TargetCursor
          targetSelector="button, a.btn, .btn, .card, aside a, header a, table tbody tr, .cursor-target"
          spinDuration={2}
          hideDefaultCursor
          showOnlyOnTarget
          parallaxOn
        />

        <AntigravityBackground />

        <div className="relative z-10">
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<RootRoute />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              <Route
                path="/dashboard"
                element={<AuthenticatedPage><UserDashboard /></AuthenticatedPage>}
              />

              <Route
                path="/community-admin"
                element={
                  <AuthenticatedPage roles={['community_admin', 'super_admin']}>
                    <CommunityAdminDashboard />
                  </AuthenticatedPage>
                }
              />

              <Route
                path="/super-admin"
                element={
                  <AuthenticatedPage roles={['super_admin']}>
                    <SuperAdminDashboard />
                  </AuthenticatedPage>
                }
              />

              <Route path="/profile" element={<AuthenticatedPage><Profile /></AuthenticatedPage>} />
              <Route path="/profile/:id" element={<AuthenticatedPage><Profile /></AuthenticatedPage>} />
              <Route path="/settings" element={<AuthenticatedPage><Settings /></AuthenticatedPage>} />
              <Route path="/batch-finder" element={<AuthenticatedPage><BatchFinder /></AuthenticatedPage>} />
              <Route path="/connections" element={<AuthenticatedPage><Connections /></AuthenticatedPage>} />
              <Route path="/memories" element={<AuthenticatedPage><MemoryLane /></AuthenticatedPage>} />
              <Route path="/communities" element={<AuthenticatedPage><Communities /></AuthenticatedPage>} />
              <Route path="/communities/:id" element={<AuthenticatedPage><CommunityDetail /></AuthenticatedPage>} />
              <Route path="/messages" element={<AuthenticatedPage><Messages /></AuthenticatedPage>} />
              <Route path="/opportunities" element={<AuthenticatedPage><Opportunities /></AuthenticatedPage>} />
              <Route path="/reunions" element={<AuthenticatedPage><Reunions /></AuthenticatedPage>} />
              <Route path="/reunions/:id/wall" element={<AuthenticatedPage><ReunionWall /></AuthenticatedPage>} />
              <Route path="/alumni-map" element={<AuthenticatedPage><AlumniMap /></AuthenticatedPage>} />
              <Route path="/mentorship" element={<AuthenticatedPage><Mentorship /></AuthenticatedPage>} />
              <Route path="/then-and-now" element={<AuthenticatedPage><ThenAndNow /></AuthenticatedPage>} />
              <Route path="/verification" element={<AuthenticatedPage><Verification /></AuthenticatedPage>} />
              <Route path="/trips" element={<AuthenticatedPage><Trips /></AuthenticatedPage>} />
              <Route path="/volunteer" element={<AuthenticatedPage><Volunteer /></AuthenticatedPage>} />
              <Route path="/notifications" element={<AuthenticatedPage><Notifications /></AuthenticatedPage>} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}
