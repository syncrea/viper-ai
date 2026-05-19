import { theme } from '../lib/theme';
import type { Phase } from '../lib/content';

interface Props {
  phases: Phase[];
}

// oklch hue 130 → 95 sweeps green leftmost → yellow rightmost across the strip.
function phaseColor(i: number, count: number): string {
  const t = count > 1 ? i / (count - 1) : 0;
  const hue = 130 - t * 35;
  return `oklch(0.85 0.22 ${hue})`;
}

export function PhaseStrip({ phases }: Props) {
  return (
    <div
      className="grid-phase-strip"
      style={{
        border: `1px solid ${theme.border}`,
        borderRadius: 4,
        overflow: 'hidden',
      }}
    >
      {phases.map((p, i) => (
        <div
          key={p.letter}
          style={{
            padding: '24px 22px',
            background: theme.surface,
            borderRight:
              i < phases.length - 1 ? `1px solid ${theme.border}` : 'none',
            position: 'relative',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              marginBottom: 14,
            }}
          >
            <span
              style={{
                fontFamily: '"Geist Mono", monospace',
                fontWeight: 800,
                fontSize: 56,
                color: phaseColor(i, phases.length),
                lineHeight: 1,
                letterSpacing: '-0.04em',
              }}
            >
              {p.letter}
            </span>
            <span
              style={{
                color: theme.muted,
                fontSize: 10,
                letterSpacing: '0.14em',
              }}
            >
              0{i + 1}
              {p.optional ? ' · opt' : ''}
            </span>
          </div>
          <div
            style={{
              color: theme.text,
              fontSize: 13,
              fontWeight: 600,
              marginBottom: 4,
            }}
          >
            {p.name}
          </div>
          <div
            style={{
              color: theme.muted,
              fontSize: 11.5,
              lineHeight: 1.55,
              marginBottom: 14,
            }}
          >
            {p.blurb}
          </div>
          <div
            style={{
              color: theme.faint,
              fontSize: 10.5,
              fontFamily: '"Geist Mono", monospace',
            }}
          >
            <span style={{ color: theme.yellow }}>→</span> {p.artifact}
          </div>
        </div>
      ))}
    </div>
  );
}
