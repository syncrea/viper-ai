'use client';

import { useEffect, useState } from 'react';
import { theme } from '../lib/theme';
import type { TerminalLine } from '../lib/content';

interface Props {
  lines: TerminalLine[];
  charMs?: number;
  linePauseMs?: number;
  loopPauseMs?: number;
}

export function TypingTerminal({
  lines,
  charMs = 16,
  linePauseMs = 240,
  loopPauseMs = 3200,
}: Props) {
  const [rendered, setRendered] = useState<TerminalLine[]>(
    lines.map((l) => ({ ...l, text: '' })),
  );
  const [cursor, setCursor] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const timeouts: ReturnType<typeof setTimeout>[] = [];
    const schedule = (fn: () => void, ms: number) => {
      const t = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timeouts.push(t);
    };

    const run = () => {
      setRendered(lines.map((l) => ({ ...l, text: '' })));
      let t = 0;
      lines.forEach((line, li) => {
        if (line.text.length === 0) {
          schedule(() => {
            setRendered((prev) => {
              const next = [...prev];
              next[li] = { ...line };
              return next;
            });
          }, t);
        } else {
          for (let i = 1; i <= line.text.length; i++) {
            schedule(() => {
              setRendered((prev) => {
                const next = [...prev];
                next[li] = { ...line, text: line.text.slice(0, i) };
                return next;
              });
            }, t);
            t += charMs;
          }
        }
        t += linePauseMs;
      });
      schedule(run, t + loopPauseMs);
    };
    run();

    const blink = setInterval(() => setCursor((c) => !c), 520);
    return () => {
      cancelled = true;
      timeouts.forEach(clearTimeout);
      clearInterval(blink);
    };
  }, [lines, charMs, linePauseMs, loopPauseMs]);

  return (
    <div
      style={{
        background: theme.surface,
        border: `1px solid ${theme.border}`,
        borderRadius: 4,
        fontFamily: '"Geist Mono", ui-monospace, monospace',
        fontSize: 13,
        lineHeight: 1.65,
        minHeight: 340,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 12px',
          borderBottom: `1px solid ${theme.border}`,
          color: theme.muted,
          fontSize: 11,
          letterSpacing: '0.04em',
        }}
      >
        <span
          style={{
            width: 9,
            height: 9,
            borderRadius: 9,
            background: '#2a2d31',
          }}
        />
        <span
          style={{
            width: 9,
            height: 9,
            borderRadius: 9,
            background: '#2a2d31',
          }}
        />
        <span
          style={{
            width: 9,
            height: 9,
            borderRadius: 9,
            background: '#2a2d31',
          }}
        />
        <span style={{ marginLeft: 8 }}>~/projects/viper-demo — zsh</span>
        <span style={{ marginLeft: 'auto' }}>80×24</span>
      </div>
      <div style={{ padding: '18px 20px', minHeight: 290 }}>
        {rendered.map((l, i) => (
          <div
            key={i}
            style={{
              color:
                l.kind === 'cmd'
                  ? theme.text
                  : l.kind === 'ok'
                    ? theme.green
                    : theme.muted,
              whiteSpace: 'pre',
            }}
          >
            {l.text}
            {i === rendered.length - 1 ? (
              <span
                style={{
                  color: theme.yellow,
                  opacity: cursor ? 1 : 0,
                }}
              >
                █
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
