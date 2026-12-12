import { resolveMediaUrl } from '../api/client';

export default function Avatar({ src, name = 'User', size = 44 }) {
  const resolvedSrc = resolveMediaUrl(src);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

  if (resolvedSrc) {
    return (
      <img
        src={resolvedSrc}
        alt={name}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          border: '1px solid #313131',
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: '#272727',
        border: '1px solid #313131',
        color: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 600,
        fontSize: Math.max(12, Math.floor(size * 0.36)),
        flexShrink: 0,
      }}
    >
      {initials || 'CB'}
    </div>
  );
}
