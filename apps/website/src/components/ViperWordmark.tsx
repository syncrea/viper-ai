import { wordmarkGradient } from '../lib/theme';

interface Props {
  size?: number | string;
  weight?: number;
  letterSpacing?: number;
}

export function ViperWordmark({
  size = 96,
  weight = 900,
  letterSpacing = -0.04,
}: Props) {
  return (
    <span
      style={{
        fontFamily: '"Geist Mono", ui-monospace, monospace',
        fontWeight: weight,
        fontSize: size,
        letterSpacing: `${letterSpacing}em`,
        backgroundImage: wordmarkGradient,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        color: 'transparent',
        lineHeight: 1,
        display: 'inline-block',
      }}
    >
      VIPER
    </span>
  );
}
