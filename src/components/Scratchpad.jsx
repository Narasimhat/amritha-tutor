import React, { useEffect, useRef, useState } from 'react';

const INK_COLORS = [
  { id: 'indigo', hex: '#4f46e5', label: 'Indigo' },
  { id: 'teal', hex: '#0d9488', label: 'Teal' },
  { id: 'rose', hex: '#e11d48', label: 'Berry' },
  { id: 'slate', hex: '#1e293b', label: 'Ink' }
];

export default function Scratchpad({ resetKey }) {
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState('#4f46e5');
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const strokesRef = useRef([]);
  const currentStrokeRef = useRef([]);

  function redraw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Subtle notebook grid
    ctx.strokeStyle = '#eef2ff';
    ctx.lineWidth = 1;
    for (let x = 24; x < canvas.width; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 24; y < canvas.height; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    // Strokes
    for (const st of strokesRef.current) {
      if (st.points.length < 2) continue;
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(st.points[0].x, st.points[0].y);
      for (let i = 1; i < st.points.length; i += 1) {
        ctx.lineTo(st.points[i].x, st.points[i].y);
      }
      ctx.stroke();
    }
  }

  useEffect(() => {
    strokesRef.current = [];
    if (open) redraw();
  }, [resetKey, open]);

  function getPoint(e) {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  function handlePointerDown(e) {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    const stroke = { color, points: [pt] };
    currentStrokeRef.current = stroke;
    strokesRef.current.push(stroke);
  }

  function handlePointerMove(e) {
    if (!drawingRef.current) return;
    e.preventDefault();
    const pt = getPoint(e);
    currentStrokeRef.current.points.push(pt);
    redraw();
  }

  function handlePointerUp() {
    drawingRef.current = false;
  }

  function handleUndo() {
    strokesRef.current.pop();
    redraw();
  }

  function handleClear() {
    strokesRef.current = [];
    redraw();
  }

  return (
    <div className="scratchpad-wrap">
      <button type="button" className="btn ghost" onClick={() => setOpen((o) => !o)}>
        {open ? '✏️ Hide Doodle Scratchpad' : '✏️ Open Doodle Scratchpad'}
      </button>
      {open && (
        <div className="scratchpad-box">
          <div className="scratchpad-toolbar">
            <div className="swatch-row">
              {INK_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.label}
                  className={`swatch-btn ${color === c.hex ? 'active' : ''}`}
                  style={{ background: c.hex }}
                  onClick={() => setColor(c.hex)}
                />
              ))}
            </div>
            <div className="action-row" style={{ marginTop: 0 }}>
              <button type="button" className="btn ghost small" onClick={handleUndo}>↩️ Undo</button>
              <button type="button" className="btn ghost small" onClick={handleClear}>🧹 Clear</button>
            </div>
          </div>
          <canvas
            ref={canvasRef}
            width={640}
            height={220}
            className="scratchpad-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />
        </div>
      )}
    </div>
  );
}
