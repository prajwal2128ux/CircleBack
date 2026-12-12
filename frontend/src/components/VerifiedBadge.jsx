import { SealCheck, Clock, WarningCircle } from '@phosphor-icons/react';

export default function VerifiedBadge({ status, showUnverified = false, size = 'sm' }) {
  if (!status || status === 'unverified') {
    if (!showUnverified) return null;
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
        Unverified
      </span>
    );
  }

  if (status === 'verified') {
    return (
      <span
        title="Verified Alumnus"
        className="inline-flex items-center gap-1 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold text-indigo-400"
      >
        <SealCheck size={size === 'lg' ? 15 : 13} weight="fill" />
        <span>Verified</span>
      </span>
    );
  }

  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-400">
        <Clock size={12} />
        <span>Pending</span>
      </span>
    );
  }

  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-500/15 px-2 py-0.5 text-[11px] font-medium text-red-400">
        <WarningCircle size={12} />
        <span>Rejected</span>
      </span>
    );
  }

  return null;
}
