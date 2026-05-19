import { theme } from '../lib/theme';

interface Props {
  command: string;
  size?: 'sm' | 'lg';
  maxWidth?: number;
}

export function InstallBar({ command, size = 'sm', maxWidth = 540 }: Props) {
  const isLg = size === 'lg';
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
      <span
        style={{
          color: theme.bg,
          background: theme.yellow,
          padding: isLg ? '6px 12px' : '4px 10px',
          fontSize: isLg ? 11 : 10.5,
          letterSpacing: '0.1em',
          borderRadius: 2,
          fontWeight: 700,
        }}
      >
        COPY
      </span>
    </div>
  );
}
