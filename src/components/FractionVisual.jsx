import React from 'react';

const BAR_COLORS = ['#6366f1', '#0d9488', '#f59e0b'];

/**
 * Extracts simple fractions (e.g. 1/4, 3/8) from a math prompt and renders
 * interactive visual fraction bars so visual learners can see denominators clearly.
 */
export function extractFractions(text) {
  const matches = [...String(text || '').matchAll(/\b(\d{1,2})\s*\/\s*(\d{1,2})\b/g)];
  const out = [];
  for (const m of matches) {
    const n = Number(m[1]);
    const d = Number(m[2]);
    if (d >= 2 && d <= 16 && n >= 0 && n <= d * 2) {
      out.push({ n, d, label: `${n}/${d}` });
    }
    if (out.length >= 3) break;
  }
  return out;
}

export default function FractionVisual({ prompt }) {
  const fractions = extractFractions(prompt);
  if (!fractions.length) return null;

  return (
    <div className="fraction-visual-box" aria-label="Visual fraction bars">
      <div className="small muted" style={{ marginBottom: 6 }}>🎨 Visual Fraction Bars</div>
      <div className="fraction-bars">
        {fractions.map((f, idx) => {
          const fillColor = BAR_COLORS[idx % BAR_COLORS.length];
          const filled = Math.min(f.n, f.d);
          const cells = Array.from({ length: f.d }, (_, i) => i < filled);
          return (
            <div key={`${f.label}-${idx}`} className="fraction-bar-row">
              <span className="fraction-label">{f.label}</span>
              <svg
                viewBox={`0 0 ${f.d * 28} 26`}
                className="fraction-svg"
                role="img"
                aria-label={`${f.n} out of ${f.d} parts shaded`}
              >
                {cells.map((isFilled, i) => (
                  <rect
                    key={i}
                    x={i * 28 + 1.5}
                    y={2}
                    width={25}
                    height={22}
                    rx={4}
                    fill={isFilled ? fillColor : '#f1f5f9'}
                    stroke={isFilled ? fillColor : '#cbd5e1'}
                    strokeWidth="1.5"
                  />
                ))}
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
}
