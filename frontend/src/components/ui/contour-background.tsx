import { useEffect, useRef } from 'react';
import { useTheme } from '@/context/ThemeContext';

// Smooth 2D gradient noise with quintic interpolation for organic topographic contours
function makeNoise(seed = 42) {
  const perm = new Uint8Array(512);
  let s = seed >>> 0;
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number) => a + t * (b - a);
  const grad = (hash: number, x: number, y: number) => {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) !== 0 ? -u : u) + ((h & 2) !== 0 ? -2 * v : 2 * v);
  };

  return (x: number, y: number) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const aa = perm[perm[X] + Y];
    const ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y];
    const bb = perm[perm[X + 1] + Y + 1];
    return lerp(
      lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u),
      lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u),
      v,
    );
  };
}

export function ContourBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const themeCtx = useTheme() as { theme: 'dark' | 'light' } | null;
  const theme = themeCtx?.theme ?? 'dark';
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const noise = makeNoise(1337);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    // Smooth cursor tracking so contour elevation bends interactively around the pointer
    const pointer = { tx: -9999, ty: -9999, x: -9999, y: -9999, active: 0, targetActive: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      if (pointer.x < -5000) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      }
      pointer.targetActive = 1;
    };
    const onPointerLeave = () => {
      pointer.targetActive = 0;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const cell = 16;
    const levels = 12;
    const start = performance.now();

    const draw = (now: number) => {
      const t = reduceMotion ? 0 : (now - start) * 0.00024;
      const isDark = themeRef.current === 'dark';

      // Lerp pointer coordinates and influence
      pointer.x += (pointer.tx - pointer.x) * 0.1;
      pointer.y += (pointer.ty - pointer.y) * 0.1;
      pointer.active += (pointer.targetActive - pointer.active) * 0.08;

      ctx.clearRect(0, 0, width, height);

      const cols = Math.ceil(width / cell) + 1;
      const rows = Math.ceil(height / cell) + 1;
      const field = new Float32Array(cols * rows);

      const scale = 0.0034;
      const radiusSq = 210 * 210;
      const bumpStrength = 0.42 * pointer.active;

      for (let r = 0; r < rows; r++) {
        const py = r * cell;
        const ny = py * scale;
        const dy = py - pointer.y;
        const dy2 = dy * dy;
        for (let c = 0; c < cols; c++) {
          const px = c * cell;
          const nx = px * scale;
          let v =
            noise(nx + t * 0.85, ny + t * 0.5) * 0.72 +
            noise(nx * 2.15 - t * 0.45, ny * 2.15 + t * 0.35) * 0.28;

          if (!reduceMotion && bumpStrength > 0.005) {
            const dx = px - pointer.x;
            const dist2 = dx * dx + dy2;
            if (dist2 < radiusSq * 3.5) {
              v += Math.exp(-dist2 / radiusSq) * bumpStrength;
            }
          }
          field[r * cols + c] = v;
        }
      }

      for (let l = 0; l < levels; l++) {
        const iso = -0.9 + (l / (levels - 1)) * 1.85;
        const isMajor = l % 3 === 0;
        ctx.beginPath();
        ctx.lineWidth = isMajor ? 1.45 : 0.85;
        ctx.strokeStyle = isDark
          ? isMajor
            ? 'rgba(255, 255, 255, 0.34)'
            : 'rgba(255, 255, 255, 0.14)'
          : isMajor
            ? 'rgba(0, 0, 0, 0.36)'
            : 'rgba(0, 0, 0, 0.15)';

        for (let r = 0; r < rows - 1; r++) {
          const y0 = r * cell;
          const y1 = y0 + cell;
          for (let c = 0; c < cols - 1; c++) {
            const x0 = c * cell;
            const x1 = x0 + cell;
            const v0 = field[r * cols + c];
            const v1 = field[r * cols + c + 1];
            const v2 = field[(r + 1) * cols + c + 1];
            const v3 = field[(r + 1) * cols + c];

            let code = 0;
            if (v0 > iso) code |= 8;
            if (v1 > iso) code |= 4;
            if (v2 > iso) code |= 2;
            if (v3 > iso) code |= 1;
            if (code === 0 || code === 15) continue;

            const interp = (a: number, b: number) => {
              const d = b - a;
              return Math.abs(d) < 1e-6 ? 0.5 : (iso - a) / d;
            };

            const topX = x0 + interp(v0, v1) * cell;
            const rightY = y0 + interp(v1, v2) * cell;
            const bottomX = x0 + interp(v3, v2) * cell;
            const leftY = y0 + interp(v0, v3) * cell;

            const seg = (ax: number, ay: number, bx: number, by: number) => {
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
            };

            switch (code) {
              case 1:
              case 14:
                seg(x0, leftY, bottomX, y1);
                break;
              case 2:
              case 13:
                seg(bottomX, y1, x1, rightY);
                break;
              case 3:
              case 12:
                seg(x0, leftY, x1, rightY);
                break;
              case 4:
              case 11:
                seg(topX, y0, x1, rightY);
                break;
              case 5:
                seg(x0, leftY, topX, y0);
                seg(bottomX, y1, x1, rightY);
                break;
              case 6:
              case 9:
                seg(topX, y0, bottomX, y1);
                break;
              case 7:
              case 8:
                seg(x0, leftY, topX, y0);
                break;
              case 10:
                seg(topX, y0, x1, rightY);
                seg(x0, leftY, bottomX, y1);
                break;
            }
          }
        }
        ctx.stroke();
      }

      if (!reduceMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 h-full w-full"
    />
  );
}
