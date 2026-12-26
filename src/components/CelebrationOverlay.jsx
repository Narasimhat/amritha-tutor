import React from 'react';

const PIECES = [
  { left: '8%', color: '#6366f1', delay: '0s' },
  { left: '18%', color: '#f59e0b', delay: '0.1s' },
  { left: '28%', color: '#10b981', delay: '0.05s' },
  { left: '38%', color: '#ec4899', delay: '0.15s' },
  { left: '48%', color: '#3b82f6', delay: '0.02s' },
  { left: '58%', color: '#facc15', delay: '0.12s' },
  { left: '68%', color: '#8b5cf6', delay: '0.08s' },
  { left: '78%', color: '#14b8a6', delay: '0.18s' },
  { left: '88%', color: '#f97316', delay: '0.04s' }
];

export default function CelebrationOverlay({ celebration }) {
  if (!celebration) return null;
  return (
    <div className="celebration-overlay" role="status" aria-live="polite">
      <div className="confetti-layer" aria-hidden="true">
        {PIECES.map((p, idx) => (
          <span
            key={idx}
            className="confetti-piece"
            style={{ left: p.left, background: p.color, animationDelay: p.delay }}
          />
        ))}
      </div>
      <div className="celebration-toast">
        <strong>{celebration.title}</strong>
        {celebration.subtitle && <span>{celebration.subtitle}</span>}
      </div>
    </div>
  );
}
