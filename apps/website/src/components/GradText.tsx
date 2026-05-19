import { CSSProperties, ReactNode } from 'react';
import { textGradient } from '../lib/theme';

interface Props {
  children: ReactNode;
  style?: CSSProperties;
}

export function GradText({ children, style }: Props) {
  return (
    <span
      style={{
        backgroundImage: textGradient,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        color: 'transparent',
        ...style,
      }}
    >
      {children}
    </span>
  );
}
