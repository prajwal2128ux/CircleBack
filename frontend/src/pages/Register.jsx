import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Buildings, CalendarBlank, Envelope, Eye, EyeSlash, Lock, User } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    institution: '',
    batchYear: '',
    role: 'user',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('First name and last name are required.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name: `${form.firstName.trim()} ${form.lastName.trim()}`,
        email: form.email,
        password: form.password,
        institution: form.institution,
        batchYear: form.batchYear,
        role: form.role,
      });
      navigate(user.role === 'community_admin' ? '/community-admin' : '/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass =
    'w-full h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] body-6 focus:border-[var(--text-primary)] focus:outline-none transition-colors duration-300';

  return (
    <div className="min-h-screen w-full bg-transparent text-[var(--text-primary)] flex items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-[min(850px,95%)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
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
          <h1 className="heading-4 text-[var(--text-primary)]">Join CircleBack</h1>
          <p className="body-6 text-[var(--text-secondary)] mt-1">
            Create your alumni profile and start reconnecting with your batch.
          </p>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">First name</label>
              <div className="relative">
                <User size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  className={`${fieldClass} pl-10 pr-3`}
                  name="firstName"
                  required
                  placeholder="Maya"
                  value={form.firstName}
                  onChange={handleChange}
                />
              </div>
            </div>
            <div>
              <label className="label">Last name</label>
              <div className="relative">
                <User size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  className={`${fieldClass} pl-10 pr-3`}
                  name="lastName"
                  required
                  placeholder="Patel"
                  value={form.lastName}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          <div>
            <label className="label">Email address</label>
            <div className="relative">
              <Envelope size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                className={`${fieldClass} pl-10 pr-3`}
                type="email"
                name="email"
                required
                placeholder="maya@example.com"
                value={form.email}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  className={`${fieldClass} pl-10 pr-10`}
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  minLength={6}
                  placeholder="Min 6 characters"
                  value={form.password}
                  onChange={handleChange}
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
            <div>
              <label className="label">Confirm password</label>
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  className={`${fieldClass} pl-10 pr-10`}
                  type={showConfirm ? 'text' : 'password'}
                  name="confirmPassword"
                  required
                  minLength={6}
                  placeholder="Confirm password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirm ? <EyeSlash size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label">School or college</label>
              <div className="relative">
                <Buildings size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  className={`${fieldClass} pl-10 pr-3`}
                  name="institution"
                  placeholder="National Institute"
                  value={form.institution}
                  onChange={handleChange}
                />
              </div>
            </div>
            <div>
              <label className="label">Batch year</label>
              <div className="relative">
                <CalendarBlank size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  className={`${fieldClass} pl-10 pr-3`}
                  name="batchYear"
                  placeholder="2018"
                  value={form.batchYear}
                  onChange={handleChange}
                />
              </div>
            </div>
            <div>
              <label className="label">Role</label>
              <select className={`${fieldClass} px-3`} name="role" value={form.role} onChange={handleChange}>
                <option value="user" className="bg-[var(--bg-card)] text-[var(--text-primary)]">Alumni</option>
                <option value="community_admin" className="bg-[var(--bg-card)] text-[var(--text-primary)]">Chapter lead</option>
              </select>
            </div>
          </div>

          <button className="btn btn-primary w-full h-11 mt-2 button-md" type="submit" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center body-6 text-[var(--text-secondary)]">
          Already have an account?{' '}
          <Link to="/login" className="body-4 text-[var(--text-primary)] hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
