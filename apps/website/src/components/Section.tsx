import { ReactNode } from 'react';
import { theme } from '../lib/theme';

interface Props {
  id?: string;
  numId: string;
  kicker: string;
  title: string;
  children: ReactNode;
}

export function Section({ id, numId, kicker, title, children }: Props) {
  return (
    <section
      id={id}
      className="pad-section"
      style={{
        borderTop: `1px solid ${theme.border}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: 24,
          marginBottom: 36,
        }}
      >
        <span
          style={{
            color: theme.yellow,
            fontFamily: '"Geist Mono", monospace',
            fontSize: 11,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
          }}
        >
          {numId}
        </span>
        <span
          style={{
            color: theme.muted,
            fontFamily: '"Geist Mono", monospace',
            fontSize: 11,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
          }}
        >
          {kicker}
        </span>
      </div>
      <h2
        style={{
          fontFamily: '"Geist Mono", monospace',
          fontWeight: 700,
          fontSize: 30,
          color: theme.text,
          margin: '0 0 36px',
          letterSpacing: '-0.02em',
          lineHeight: 1.15,
        }}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
