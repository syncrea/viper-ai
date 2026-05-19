'use client';

import { useState } from 'react';
import { theme } from '../lib/theme';

interface Props {
  command: string;
  size?: 'sm' | 'lg';
  maxWidth?: number;
}

export function InstallBar({ command, size = 'sm', maxWidth = 540 }: Props) {
  const isLg = size === 'lg';
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard?.writeText
      ) {
        await navigator.clipboard.writeText(command);
      } else {
        // Fallback for older browsers / non-secure contexts.
        const ta = document.createElement('textarea');
        ta.value = command;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard write failed (e.g., permission denied) — leave state alone.
    }
  };

  return (
    <div
      style={{
        background: theme.surface,
        border: `1px solid ${theme.borderStrong}`,
        borderRadius: 4,
        padding: isLg ? '18px 22px' : '14px 18px',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        maxWidth,
      }}
    >
      <span style={{ color: theme.yellow, fontSize: isLg ? 15 : 14 }}>$</span>
      <span
        style={{
          color: theme.text,
          fontSize: isLg ? 15 : 13.5,
          flex: 1,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {command}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? 'Copied to clipboard' : 'Copy install command'}
        style={{
          color: theme.bg,
          background: theme.yellow,
          padding: isLg ? '6px 12px' : '4px 10px',
          fontSize: isLg ? 11 : 10.5,
          letterSpacing: '0.1em',
          borderRadius: 2,
          fontWeight: 700,
          border: 'none',
          cursor: 'pointer',
          fontFamily: 'inherit',
        }}
      >
        {copied ? 'COPIED' : 'COPY'}
      </button>
    </div>
  );
}
