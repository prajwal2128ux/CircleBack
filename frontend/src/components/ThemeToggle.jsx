import { motion, useReducedMotion } from 'framer-motion';
import { Moon, Sun } from '@phosphor-icons/react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`relative inline-flex h-8 w-[62px] shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)] ${
        isDark
          ? 'border border-[#334155] bg-[#0f172a]'
          : 'border border-[#cbd5e1] bg-[#e0eefc]'
      } ${className}`}
    >
      {/* Subtle night stars when dark mode is active */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 flex items-center gap-1 transition-opacity duration-300"
        style={{ opacity: isDark ? 0.85 : 0 }}
      >
        <span className="h-1 w-1 rounded-full bg-white/80" />
        <span className="h-0.5 w-0.5 translate-y-1.5 rounded-full bg-blue-200/80" />
        <span className="h-1 w-1 -translate-y-1 rounded-full bg-white/60" />
      </span>

      {/* Sliding knob with Sun / Moon */}
      <motion.span
        layout
        initial={false}
        animate={{ x: isDark ? 30 : 0 }}
        transition={
          reduceMotion
            ? { duration: 0.01 }
            : { type: 'spring', stiffness: 420, damping: 30 }
        }
        className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full shadow-md ${
          isDark
            ? 'bg-[#e2e8f0] text-[#0f172a]'
            : 'bg-[#ffffff] text-[#d97706]'
        }`}
      >
        {isDark ? <Moon size={14} weight="fill" /> : <Sun size={14} weight="fill" />}
      </motion.span>
    </button>
  );
}
