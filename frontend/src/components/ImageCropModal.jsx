import { useEffect, useRef, useState } from 'react';
import { MagnifyingGlassMinus, MagnifyingGlassPlus, X } from '@phosphor-icons/react';

export default function ImageCropModal({
  imageSrc,
  aspectRatio = 1,
  circular = false,
  title = 'Crop & Reposition Photo',
  outputWidth = 800,
  fileName = 'cropped.jpg',
  onCancel,
  onSave,
}) {
  const [imgEl, setImgEl] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const canvasRef = useRef(null);

  const previewWidth = aspectRatio > 1.5 ? 520 : 320;
  const previewHeight = Math.round(previewWidth / aspectRatio);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setImgEl(img);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    canvas.width = previewWidth;
    canvas.height = previewHeight;

    ctx.clearRect(0, 0, previewWidth, previewHeight);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, previewWidth, previewHeight);

    const baseScale = Math.max(previewWidth / imgEl.width, previewHeight / imgEl.height);
    const scale = baseScale * zoom;
    const drawW = imgEl.width * scale;
    const drawH = imgEl.height * scale;

    const maxOffsetX = Math.max(0, (drawW - previewWidth) / 2);
    const maxOffsetY = Math.max(0, (drawH - previewHeight) / 2);
    const clampedX = Math.max(-maxOffsetX, Math.min(maxOffsetX, offset.x));
    const clampedY = Math.max(-maxOffsetY, Math.min(maxOffsetY, offset.y));

    const drawX = (previewWidth - drawW) / 2 + clampedX;
    const drawY = (previewHeight - drawH) / 2 + clampedY;

    ctx.drawImage(imgEl, drawX, drawY, drawW, drawH);
  }, [imgEl, zoom, offset, previewWidth, previewHeight]);

  const handlePointerDown = (e) => {
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragging || !imgEl) return;
    const baseScale = Math.max(previewWidth / imgEl.width, previewHeight / imgEl.height);
    const scale = baseScale * zoom;
    const maxOffsetX = Math.max(0, (imgEl.width * scale - previewWidth) / 2);
    const maxOffsetY = Math.max(0, (imgEl.height * scale - previewHeight) / 2);

    const nextX = dragStartRef.current.ox + (e.clientX - dragStartRef.current.x);
    const nextY = dragStartRef.current.oy + (e.clientY - dragStartRef.current.y);
    setOffset({
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextX)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextY)),
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleSave = async () => {
    if (!imgEl) return;
    setSaving(true);
    try {
      const outW = outputWidth;
      const outH = Math.round(outputWidth / aspectRatio);
      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const ctx = outCanvas.getContext('2d');

      const baseScale = Math.max(previewWidth / imgEl.width, previewHeight / imgEl.height);
      const scale = baseScale * zoom;
      const drawW = imgEl.width * scale;
      const drawH = imgEl.height * scale;
      const maxOffsetX = Math.max(0, (drawW - previewWidth) / 2);
      const maxOffsetY = Math.max(0, (drawH - previewHeight) / 2);
      const clampedX = Math.max(-maxOffsetX, Math.min(maxOffsetX, offset.x));
      const clampedY = Math.max(-maxOffsetY, Math.min(maxOffsetY, offset.y));

      const ratio = outW / previewWidth;
      const drawX = ((previewWidth - drawW) / 2 + clampedX) * ratio;
      const drawY = ((previewHeight - drawH) / 2 + clampedY) * ratio;

      ctx.drawImage(imgEl, drawX, drawY, drawW * ratio, drawH * ratio);

      const blob = await new Promise((resolve) => outCanvas.toBlob(resolve, 'image/jpeg', 0.92));
      const file = new File([blob], fileName, { type: 'image/jpeg' });
      await onSave(file);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="card w-full max-w-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="title-3">{title}</h3>
          <button type="button" onClick={onCancel} className="btn btn-outline btn-sm px-2">
            <X size={16} />
          </button>
        </div>

        <p className="caption-4 text-[var(--text-secondary)]">
          Drag the image to reposition and use the zoom slider to crop.
        </p>

        <div className="flex justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black/40 p-3">
          <div
            className="relative overflow-hidden select-none touch-none"
            style={{
              width: previewWidth,
              maxWidth: '100%',
              aspectRatio: `${previewWidth} / ${previewHeight}`,
              borderRadius: circular ? '9999px' : '10px',
              cursor: dragging ? 'grabbing' : 'grab',
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            <canvas ref={canvasRef} className="h-full w-full block" />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <MagnifyingGlassMinus size={16} className="text-[var(--text-secondary)]" />
          <input
            type="range"
            min="1"
            max="3"
            step="0.05"
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1"
            style={{ width: 'auto' }}
          />
          <MagnifyingGlassPlus size={16} className="text-[var(--text-secondary)]" />
          <span className="caption-4 w-12 text-right">{zoom.toFixed(1)}x</span>
        </div>

        <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            className="btn btn-outline btn-sm"
          >
            Reset
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onCancel} className="btn btn-outline btn-sm">
              Cancel
            </button>
            <button type="button" onClick={handleSave} disabled={saving || !imgEl} className="btn btn-primary btn-sm">
              {saving ? 'Saving...' : 'Save Photo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
