import { type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, useState } from 'react';
import { motion, useReducedMotion, useSpring } from 'motion/react';
import { cn } from '@/lib/utils';

export const LIQUID_BACKDROP_IMAGE =
  'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1920&q=80';

/**
 * Fixed atmospheric backdrop rendered behind the entire CircleBack UI so every
 * translucent glass surface visibly refracts and blurs rich imagery and depth.
 */
export function LiquidGlassBackdrop({
  image = LIQUID_BACKDROP_IMAGE,
  variant = 'app',
}: {
  image?: string;
  variant?: 'landing' | 'auth' | 'app';
}) {
  const reduce = useReducedMotion() ?? false;

  return (
    <div className="lg-backdrop" aria-hidden="true">
      <div className={cn('lg-backdrop-drift', reduce && 'lg-no-anim')}>
        <img
          src={image}
          alt=""
          className="lg-backdrop-img"
          draggable={false}
          loading="eager"
        />
      </div>
      <div className={cn('lg-backdrop-orbs', variant === 'landing' && 'is-vivid')} />
      <div className="lg-backdrop-shade" />
    </div>
  );
}

/**
 * Apple iOS Liquid Glass inspired surface with optional pointer-tracking glare
 * and subtle iridescent rim refraction inspired by the Vitra glass material.
 */
export function LiquidGlassCard({
  children,
  className,
  iridescent = false,
  interactive = true,
  style,
}: {
  children: ReactNode;
  className?: string;
  iridescent?: boolean;
  interactive?: boolean;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion() ?? false;
  const gx = useSpring(0, { stiffness: 240, damping: 28 });
  const gy = useSpring(0, { stiffness: 240, damping: 28 });
  const [glare, setGlare] = useState(false);

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || reduce) return;
    const rect = e.currentTarget.getBoundingClientRect();
    gx.set(e.clientX - rect.left);
    gy.set(e.clientY - rect.top);
    if (!glare) setGlare(true);
  };

  const onPointerLeave = () => {
    if (glare) setGlare(false);
  };

  return (
    <div
      className={cn('lg-surface', interactive && 'lg-surface-hover', className)}
      style={style}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      {iridescent && (
        <div className="lg-rim" aria-hidden="true">
          <i />
        </div>
      )}
      <div className="lg-sheen" aria-hidden="true" />
      {interactive && !reduce && (
        <motion.div
          className="lg-glare"
          aria-hidden="true"
          style={{ x: gx, y: gy }}
          animate={{ opacity: glare ? 1 : 0 }}
          transition={{ duration: glare ? 0.35 : 0.6 }}
        />
      )}
      <div className="relative z-[2]">{children}</div>
    </div>
  );
}
