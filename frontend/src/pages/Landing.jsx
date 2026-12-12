import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  CalendarBlank,
  CaretDown,
  ChatCircle,
  Compass,
  Heart,
  Image as ImageIcon,
  List,
  PaperPlaneTilt,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import ThemeToggle from '../components/ThemeToggle';

const BASE_EASE = [0.22, 1, 0.36, 1];

const BENEFITS = [
  {
    icon: Compass,
    title: 'Find lost batchmates fast',
    detail: 'Search by school, college, graduation year, department, or current city in seconds.',
  },
  {
    icon: ImageIcon,
    title: 'Preserve shared memories',
    detail: 'Post campus photos and reunion stories with likes and comments from people who were there.',
  },
  {
    icon: UsersThree,
    title: 'Keep chapters active',
    detail: 'Run school and college groups with member directories, announcements, and event RSVPs.',
  },
  {
    icon: Briefcase,
    title: 'Open doors for your batch',
    detail: 'Share job referrals, internships, group trips, and local volunteer drives directly.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Create your profile',
    desc: 'Add your school, college, graduation year, and current role so classmates recognise you.',
  },
  {
    step: '02',
    title: 'Find your batchmates',
    desc: 'Filter the alumni directory by campus or year, send connection requests, and join your chapter.',
  },
  {
    step: '03',
    title: 'Reconnect and share',
    desc: 'Message privately, post throwback photos, RSVP to reunions, and plan group trips together.',
  },
];

const FAQS = [
  {
    q: 'Who can join CircleBack?',
    a: 'School friends, college alumni, graduate cohorts, and former workplace colleagues can register and connect.',
  },
  {
    q: 'Is CircleBack free for individual alumni?',
    a: 'Yes. Creating a profile, finding batchmates, messaging, and joining communities are free with no credit card required.',
  },
  {
    q: 'How do I find people from my graduating class?',
    a: 'Use Batch Finder after signing in to filter by institution name, graduation year, department, or city.',
  },
  {
    q: 'Can chapter leads manage their own school or college group?',
    a: 'Yes. Community admins get a dedicated dashboard to moderate posts, manage members, and organise reunions.',
  },
  {
    q: 'Can we plan group trips and volunteer drives on the platform?',
    a: 'Yes. Trip Together lets members build shared itineraries and Volunteer Connect organises local social drives.',
  },
  {
    q: 'Are private messages visible to other members?',
    a: 'No. Direct conversations are private between you and the person you message.',
  },
];

function TaglineWord({ word, reduceMotion }) {
  const ref = useRef(null);
  const [active, setActive] = useState(Boolean(reduceMotion));

  useEffect(() => {
    if (reduceMotion) {
      setActive(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true);
          obs.disconnect();
        }
      },
      { rootMargin: '0px 0px -18% 0px', threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduceMotion]);

  return (
    <span
      ref={ref}
      style={{
        opacity: active ? 1 : 0.28,
        transition: reduceMotion
          ? 'none'
          : 'opacity 600ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className="inline-block mr-[0.28em]"
    >
      {word}
    </span>
  );
}

export default function Landing() {
  const reduceMotion = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const taglineWords =
    'Your past friendships deserve a living home, not a forgotten contact list.'.split(' ');

  const navLinks = [
    { href: '#benefits', label: 'Benefits' },
    { href: '#how-it-works', label: 'How it works' },
    { href: '#communities', label: 'Communities' },
    { href: '#faq', label: 'FAQ' },
  ];

  return (
    <div className="min-h-screen bg-transparent text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] btn btn-primary"
      >
        Skip to content
      </a>

      {/* Floating Compact Translucent Navigation (B7) */}
      <div className="fixed top-4 left-0 right-0 z-50 px-4 pointer-events-none">
        <nav
          aria-label="Primary"
          className="pointer-events-auto mx-auto flex w-fit max-w-full items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2"
        >
          <a href="#main-content" className="flex items-center gap-2 shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] caption-3 text-[var(--text-primary)]">
              CB
            </span>
            <span className="title-4 text-[var(--text-primary)]">CircleBack</span>
          </a>

          <div className="hidden md:flex items-center gap-4 px-2">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="title-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2">
            <ThemeToggle />
            <Link to="/login" className="btn btn-ghost btn-sm button-sm">
              Sign in
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm button-sm">
              Join your batch
            </Link>
          </div>

          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-primary)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
              <span
                className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: mobileOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}
              >
                {mobileOpen ? <X size={18} /> : <List size={18} />}
              </span>
            </button>
          </div>
        </nav>
      </div>

      {/* Full-Height Mobile Menu Panel (B7) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-[var(--bg-black)] px-6 pt-24 pb-8 flex flex-col justify-between md:hidden">
          <div className="space-y-4">
            {navLinks.map((item, idx) => (
              <motion.a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: reduceMotion ? 0 : Math.min(idx * 0.06, 0.36),
                  duration: 0.5,
                  ease: BASE_EASE,
                }}
                className="block heading-5 text-[var(--text-primary)] py-2 border-b border-[var(--border-subtle)]"
              >
                {item.label}
              </motion.a>
            ))}
          </div>

          <div className="space-y-3">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="btn btn-outline w-full button-md"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              onClick={() => setMobileOpen(false)}
              className="btn btn-primary w-full button-md"
            >
              Join your batch
            </Link>
          </div>
        </div>
      )}

      <main id="main-content">
        {/* Hero Section (A2, B5) */}
        <section className="pt-32 pb-20 px-4 bg-transparent">
          <div className="mx-auto max-w-6xl grid lg:grid-cols-12 gap-12 items-center">
            <motion.div
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: BASE_EASE }}
              className="lg:col-span-6 space-y-6"
            >
              <h1 className="heading-1 hero-heading-gradient max-w-[680px]">
                Reconnect with your
                <br />
                alumni circle worldwide
              </h1>

              <p className="body-2 text-[var(--text-secondary)] max-w-[680px]">
                Find school friends, college batchmates, and former colleagues in one private network built for lifelong reconnection.
              </p>

              <div className="pt-2">
                <Link to="/register" className="btn btn-primary button-md">
                  Join your batch <ArrowRight size={18} />
                </Link>
              </div>

              <p className="caption-1 text-[var(--text-secondary)]">
                Built for school batches, college chapters, and workplace alumni networks.
              </p>
            </motion.div>

            <motion.div
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.7, ease: BASE_EASE }}
              className="lg:col-span-6"
            >
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2">
                <img
                  src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=80"
                  alt="Alumni friends smiling and collaborating around a table"
                  className="h-80 sm:h-96 w-full rounded-lg object-cover"
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* Problem to Solution (A2) */}
        <section className="py-16 px-4 bg-[var(--bg-surface)] border-y border-[var(--border-subtle)]">
          <div className="mx-auto max-w-6xl grid md:grid-cols-2 gap-8 items-start">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
              <span className="caption-3 text-[var(--text-secondary)]">The gap after graduation</span>
              <h2 className="heading-5 text-[var(--text-primary)] mt-2 mb-3">
                Graduating scatters your circle across cities and jobs
              </h2>
              <p className="body-6 text-[var(--text-secondary)]">
                Group chats go quiet, phone numbers change, and campus memories sit buried across old folders with no shared place to gather.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6">
              <span className="caption-3 text-[var(--text-primary)]">One connected home</span>
              <h2 className="heading-5 text-[var(--text-primary)] mt-2 mb-3">
                CircleBack brings every batch, memory, and event together
              </h2>
              <p className="body-6 text-[var(--text-secondary)]">
                Search classmates by graduation year, revisit Memory Lane, coordinate reunions, and share career referrals with people you already trust.
              </p>
            </div>
          </div>
        </section>

        {/* Mandatory Tagline Reveal Section (B11) */}
        <section className="py-24 px-4 bg-transparent">
          <div className="mx-auto max-w-5xl">
            <h2 className="heading-2 max-w-[680px] text-[var(--text-primary)]">
              {taglineWords.map((word, idx) => (
                <TaglineWord key={`${word}-${idx}`} word={word} reduceMotion={reduceMotion} />
              ))}
            </h2>
          </div>
        </section>

        {/* Benefits Section (A2, A5) */}
        <section id="benefits" className="py-20 px-4 bg-[var(--bg-surface)] border-y border-[var(--border-subtle)]">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-[680px] mb-12">
              <span className="badge mb-3">Outcomes</span>
              <h2 className="heading-3 text-[var(--text-primary)]">
                Everything needed to keep your batch close
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {BENEFITS.map(({ icon: Icon, title, detail }, idx) => (
                <motion.article
                  key={title}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ delay: idx * 0.06, duration: 0.6, ease: BASE_EASE }}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 hover:border-[var(--border-strong)] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[#272727] text-[var(--text-primary)]">
                    <Icon size={20} weight="regular" />
                  </div>
                  <h3 className="title-2 text-[var(--text-primary)] mb-2">{title}</h3>
                  <p className="body-6 text-[var(--text-secondary)]">{detail}</p>
                </motion.article>
              ))}
            </div>

            {/* Secondary platform capabilities row */}
            <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { icon: ChatCircle, label: 'Direct messaging' },
                { icon: CalendarBlank, label: 'Reunion Hub RSVPs' },
                { icon: PaperPlaneTilt, label: 'Trip Together itineraries' },
                { icon: Heart, label: 'Volunteer Connect drives' },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3"
                >
                  <Icon size={18} className="text-[var(--text-secondary)] shrink-0" />
                  <span className="body-5 text-[var(--text-primary)]">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works (A2) */}
        <section id="how-it-works" className="py-20 px-4 bg-transparent">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-[680px] mb-12">
              <span className="badge mb-3">How it works</span>
              <h2 className="heading-3 text-[var(--text-primary)]">
                Three steps back to your circle
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {STEPS.map(({ step, title, desc }, idx) => (
                <motion.article
                  key={step}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ delay: idx * 0.08, duration: 0.6, ease: BASE_EASE }}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
                >
                  <span className="caption-3 text-[var(--text-secondary)]">{step}</span>
                  <h3 className="title-1 text-[var(--text-primary)] mt-2 mb-2">{title}</h3>
                  <p className="body-6 text-[var(--text-secondary)]">{desc}</p>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* Communities Showcase (A2, B3 nested radii) */}
        <section id="communities" className="py-20 px-4 bg-[var(--bg-surface)] border-y border-[var(--border-subtle)]">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-[680px] mb-12">
              <span className="badge mb-3">Communities</span>
              <h2 className="heading-3 text-[var(--text-primary)]">
                Built for every campus and workplace chapter
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  img: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=700&q=80',
                  alt: 'College friends walking outdoors together',
                  title: 'School and college batches',
                  desc: 'Dedicated hubs for graduating years, hostels, and academic departments.',
                },
                {
                  img: 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=700&q=80',
                  alt: 'Alumni networking and talking at a reunion mixer',
                  title: 'Reunions and group trips',
                  desc: 'Organise homecoming dinners, virtual mixers, and shared travel itineraries.',
                },
                {
                  img: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=700&q=80',
                  alt: 'Professionals reviewing career opportunities together',
                  title: 'Career referrals and mentorship',
                  desc: 'Share open roles, internships, and mentorship drives with trusted alumni.',
                },
              ].map((card) => (
                <article
                  key={card.title}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2"
                >
                  <img
                    src={card.img}
                    alt={card.alt}
                    className="h-52 w-full rounded-lg object-cover"
                  />
                  <div className="p-4">
                    <h3 className="title-2 text-[var(--text-primary)] mb-2">{card.title}</h3>
                    <p className="body-6 text-[var(--text-secondary)]">{card.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section (A2, A7) */}
        <section id="faq" className="py-20 px-4 bg-transparent">
          <div className="mx-auto max-w-3xl">
            <div className="mb-10">
              <span className="badge mb-3">FAQ</span>
              <h2 className="heading-3 text-[var(--text-primary)]">Common questions</h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 p-5 text-left"
                    >
                      <span className="title-3 text-[var(--text-primary)]">{item.q}</span>
                      <CaretDown
                        size={18}
                        className="shrink-0 text-[var(--text-secondary)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 body-6 text-[var(--text-secondary)]">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Risk Reversal & Final CTA (A2) */}
        <section className="py-20 px-4 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)]">
          <div className="mx-auto max-w-3xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-8 sm:p-12">
            <h2 className="heading-3 text-[var(--text-primary)] max-w-[680px] mb-3">
              Reconnect with the people who shaped your journey
            </h2>
            <p className="body-3 text-[var(--text-secondary)] max-w-[680px] mb-6">
              Free for alumni members with no credit card required. Create your profile in under two minutes.
            </p>
            <Link to="/register" className="btn btn-primary button-md">
              Join your batch <ArrowRight size={18} />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer (B10) */}
      <footer className="border-t border-[var(--border-subtle)] bg-transparent py-12 px-4">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] caption-3 text-[var(--text-primary)]">
              CB
            </span>
            <span className="title-4 text-[var(--text-primary)]">CircleBack</span>
          </div>

          <div className="flex flex-wrap gap-6 caption-2 text-[var(--text-secondary)]">
            <a href="#main-content" className="hover:text-[var(--text-primary)] transition-colors duration-300">Back to top</a>
            <a href="#benefits" className="hover:text-[var(--text-primary)] transition-colors duration-300">Benefits</a>
            <a href="#faq" className="hover:text-[var(--text-primary)] transition-colors duration-300">FAQ</a>
            <a href="mailto:hello@circleback.com" className="hover:text-[var(--text-primary)] transition-colors duration-300">Contact</a>
            <Link to="/login" className="hover:text-[var(--text-primary)] transition-colors duration-300">Privacy policy</Link>
            <Link to="/register" className="hover:text-[var(--text-primary)] transition-colors duration-300">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
