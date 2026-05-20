import { Box, Text } from '@wolf-tui/react';
import React from 'react';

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

// Mirrors the website wordmark gradient (linear-gradient(95deg, ...)).
const GRADIENT_STOPS: ReadonlyArray<
  readonly [number, readonly [number, number, number]]
> = [
  [0.0, [0x6f, 0xe8, 0x5b]],
  [0.38, [0xb6, 0xf2, 0x3a]],
  [0.7, [0xe8, 0xe1, 0x2f]],
  [1.0, [0xf5, 0xc5, 0x18]],
];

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

const LETTER_WIDTH = LETTER_ROWS[0].length;
const LETTER_COLORS: readonly string[] = Array.from(
  { length: LETTER_WIDTH },
  (_, i) => colorAt(i / (LETTER_WIDTH - 1)),
);

export const Banner: React.FC = () => (
  <Box style={{ flexDirection: 'column' }}>
    {LETTER_ROWS.map((row, i) => (
      <Box key={i} style={{ flexDirection: 'row' }}>
        {Array.from(row).map((ch, c) => (
          <Text key={c} style={{ color: LETTER_COLORS[c] }}>
            {ch}
          </Text>
        ))}
      </Box>
    ))}
  </Box>
);
