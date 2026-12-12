import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Envelope, Eye, EyeSlash, Lock } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotNotice, setForgotNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('circleback_remember_email');
    if (saved) {
      setEmail(saved);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setForgotNotice('');
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (rememberMe) localStorage.setItem('circleback_remember_email', email);
      else localStorage.removeItem('circleback_remember_email');

      const user = await login(email, password);
      if (user.role === 'super_admin') navigate('/super-admin');
      else if (user.role === 'community_admin') navigate('/community-admin');
      else navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
    setError('');
  };

  const fieldClass =
    'w-full h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] body-6 focus:border-[var(--text-primary)] focus:outline-none transition-colors duration-300';

  return (
    <div className="min-h-screen w-full bg-transparent text-[var(--text-primary)] flex items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-[min(480px,95%)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
      >
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] caption-3 text-[var(--text-primary)]">
              CB
            </span>
            <span className="title-4 text-[var(--text-primary)]">CircleBack</span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/" className="inline-flex items-center gap-1.5 caption-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-300">
              <ArrowLeft size={14} /> Home
            </Link>
          </div>
        </div>

        <div className="mb-6">
          <h1 className="heading-4 text-[var(--text-primary)]">Sign in to CircleBack</h1>
          <p className="body-6 text-[var(--text-secondary)] mt-1">
            Enter your email and password to open your alumni network.
          </p>
        </div>

        {error && <div className="alert-error">{error}</div>}
        {forgotNotice && <div className="alert-success">{forgotNotice}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Email address</label>
            <div className="relative">
              <Envelope size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                className={`${fieldClass} pl-10 pr-3`}
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label">Password</label>
            <div className="relative">
              <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                className={`${fieldClass} pl-10 pr-10`}
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between caption-2">
            <label className="flex items-center gap-2 text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-[var(--border-strong)] bg-transparent accent-white"
              />
              Remember me
            </label>
            <button
              type="button"
              onClick={() =>
                setForgotNotice('Contact your chapter admin to reset your password, or select a demo account below.')
              }
              className="caption-1 text-[var(--text-primary)] hover:underline"
            >
              Forgot password?
            </button>
          </div>

          <button className="btn btn-primary w-full h-11 button-md" type="submit" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[var(--border-subtle)]">
          <p className="caption-4 text-[var(--text-secondary)] mb-2">
            Demo accounts (password: password123)
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => quickFill('aarav@circleback.com')}>
              Alumni user
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => quickFill('priya@circleback.com')}>
              Community admin
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => quickFill('admin@circleback.com')}>
              Super admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center body-6 text-[var(--text-secondary)]">
          New to CircleBack?{' '}
          <Link to="/register" className="body-4 text-[var(--text-primary)] hover:underline">
            Join your batch
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
