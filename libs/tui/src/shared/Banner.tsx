import { Box, Text } from '@wolf-tui/react';
import React, { useEffect, useState } from 'react';

const LETTER_ROWS: readonly string[] = [
  '@@@  @@@  @@@  @@@@@@@   @@@@@@@@  @@@@@@@ ',
  '@@@  @@@  @@@  @@@@@@@@  @@@@@@@@  @@@@@@@@',
  '@@!  @@@  @@!  @@!  @@@  @@!       @@!  @@@',
  '!@!  @!@  !@!  !@!  @!@  !@!       !@!  @!@',
  '@!@  !@!  !!@  @!@@!@!   @!!!:!    @!@!!@! ',
  '!@!  !!!  !!!  !!@!!!    !!!!!:    !!@!@!  ',
  ':!:  !!:  !!:  !!:       !!:       !!: :!! ',
  ' ::!!:!   :!:  :!:       :!:       :!:  !:!',
  '  ::::     ::   ::        :: ::::  ::   :::',
  '   :      :     :        : :: ::    :   : :',
];

const HEAD_TOP = '                                      ____';
const HEAD_MID_OPEN = ' ____________________________________/ O  \\__';
const HEAD_MID_BLINK = ' ____________________________________/ -  \\__';
const SNAKE_BODY = '<_/_\\_/_\\_/_\\_/_\\_/_\\_/_\\_/_\\_/_\\_/_______/';

// Mirrors the website wordmark gradient (linear-gradient(95deg, ...)).
const GRADIENT_STOPS: ReadonlyArray<
  readonly [number, readonly [number, number, number]]
> = [
  [0.0, [0x6f, 0xe8, 0x5b]],
  [0.38, [0xb6, 0xf2, 0x3a]],
  [0.7, [0xe8, 0xe1, 0x2f]],
  [1.0, [0xf5, 0xc5, 0x18]],
];

const SEG_BRIGHT = '#ffffff';
const SEGMENT_SIZE = 5;

function hex2(n: number): string {
  return n.toString(16).padStart(2, '0');
}

function rgb([r, g, b]: readonly [number, number, number]): string {
  return `#${hex2(r)}${hex2(g)}${hex2(b)}`;
}

function colorAt(t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  for (let i = 1; i < GRADIENT_STOPS.length; i++) {
    const [posPrev, colorPrev] = GRADIENT_STOPS[i - 1];
    const [posCur, colorCur] = GRADIENT_STOPS[i];
    if (clamped <= posCur) {
      const segT = (clamped - posPrev) / (posCur - posPrev);
      return rgb([
        Math.round(colorPrev[0] + (colorCur[0] - colorPrev[0]) * segT),
        Math.round(colorPrev[1] + (colorCur[1] - colorPrev[1]) * segT),
        Math.round(colorPrev[2] + (colorCur[2] - colorPrev[2]) * segT),
      ]);
    }
  }
  return rgb(GRADIENT_STOPS[GRADIENT_STOPS.length - 1][1]);
}

// Pre-compute per-column colors for the wordmark.
const LETTER_WIDTH = LETTER_ROWS[0].length;
const LETTER_COLORS: readonly string[] = Array.from(
  { length: LETTER_WIDTH },
  (_, i) => colorAt(i / (LETTER_WIDTH - 1)),
);

function chunk(s: string, n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < s.length; i += n) out.push(s.slice(i, i + n));
  return out;
}

const SNAKE_SEGMENTS = chunk(SNAKE_BODY, SEGMENT_SIZE);
// Each segment gets the gradient color at its midpoint along the body.
const SEG_COLORS: readonly string[] = SNAKE_SEGMENTS.map((seg, i) => {
  const start = i * SEGMENT_SIZE;
  const mid = start + seg.length / 2;
  return colorAt(SNAKE_BODY.length <= 1 ? 0 : mid / (SNAKE_BODY.length - 1));
});

// Head sits at the right edge of the snake — bias its tone to the warm end.
const HEAD_TOP_COLOR = colorAt(0.85);
const HEAD_MID_COLOR = colorAt(1);

export interface BannerProps {
  /** Stop animation (still renders one frame). Useful for snapshot tests. */
  static?: boolean;
  /** Render only the letter block — drop the snake head + slithering body. */
  compact?: boolean;
}

export const Banner: React.FC<BannerProps> = ({
  static: isStatic,
  compact,
}) => {
  const [tick, setTick] = useState(0);
  const [eyeOpen, setEyeOpen] = useState(true);

  useEffect(() => {
    if (isStatic || compact) return;
    const t = setInterval(() => setTick((p) => p + 1), 180);
    return () => clearInterval(t);
  }, [isStatic, compact]);

  useEffect(() => {
    if (isStatic || compact) return;
    const t = setInterval(() => setEyeOpen((o) => !o), 900);
    return () => clearInterval(t);
  }, [isStatic, compact]);

  const letters = (
    <>
      {LETTER_ROWS.map((row, i) => (
        <Box key={i} style={{ flexDirection: 'row' }}>
          {Array.from(row).map((ch, c) => (
            <Text key={c} style={{ color: LETTER_COLORS[c] }}>
              {ch}
            </Text>
          ))}
        </Box>
      ))}
    </>
  );

  if (compact) {
    return <Box style={{ flexDirection: 'column' }}>{letters}</Box>;
  }

  const brightIdx = tick % SNAKE_SEGMENTS.length;

  return (
    <Box style={{ flexDirection: 'column' }}>
      {letters}
      <Text style={{ color: HEAD_TOP_COLOR }}>{HEAD_TOP}</Text>
      <Text style={{ color: HEAD_MID_COLOR }}>
        {eyeOpen ? HEAD_MID_OPEN : HEAD_MID_BLINK}
      </Text>
      <Box style={{ flexDirection: 'row' }}>
        {SNAKE_SEGMENTS.map((seg, i) => (
          <Text
            key={i}
            style={{ color: i === brightIdx ? SEG_BRIGHT : SEG_COLORS[i] }}
          >
            {seg}
          </Text>
        ))}
      </Box>
    </Box>
  );
};
