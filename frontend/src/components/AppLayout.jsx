import { motion, useReducedMotion } from 'framer-motion';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function AppLayout({ children }) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="min-h-screen bg-transparent text-[var(--text-primary)] flex flex-col">
      <a
        href="#app-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] btn btn-primary"
      >
        Skip to content
      </a>
      <Navbar />
      <div className="mx-auto flex w-full max-w-[1440px] flex-1">
        <Sidebar />
        <main id="app-main" className="flex-1 min-w-0">
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
