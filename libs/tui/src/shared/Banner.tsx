import { Box, Text } from '@wolf-tui/react';
import React, { useEffect, useState } from 'react';

const LETTER_ROWS: ReadonlyArray<readonly [string, string]> = [
  ['@@@  @@@  @@@  @@@@@@@   @@@@@@@@  @@@@@@@ ', '#39ff14'],
  ['@@@  @@@  @@@  @@@@@@@@  @@@@@@@@  @@@@@@@@', '#39ff14'],
  ['@@!  @@@  @@!  @@!  @@@  @@!       @@!  @@@', '#22dd22'],
  ['!@!  @!@  !@!  !@!  @!@  !@!       !@!  @!@', '#22dd22'],
  ['@!@  !@!  !!@  @!@@!@!   @!!!:!    @!@!!@! ', '#1faa6a'],
  ['!@!  !!!  !!!  !!@!!!    !!!!!:    !!@!@!  ', '#1faa6a'],
  [':!:  !!:  !!:  !!:       !!:       !!: :!! ', '#1c8a9a'],
  [' ::!!:!   :!:  :!:       :!:       :!:  !:!', '#1c8a9a'],
  ['  ::::     ::   ::        :: ::::  ::   :::', '#226677'],
  ['   :      :     :        : :: ::    :   : :', '#225566'],
];

const HEAD_TOP = '                                      ____';
const HEAD_MID_OPEN = ' ____________________________________/ O  \\__';
const HEAD_MID_BLINK = ' ____________________________________/ -  \\__';
const SNAKE_BODY = '<_/_\\_/_\\_/_\\_/_\\_/_\\_/_\\_/_\\_/_\\_/_______/';

const SEGMENT_SIZE = 5;
const SEG_BASE = '#1c8a9a';
const SEG_BRIGHT = '#39ff14';

function chunk(s: string, n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < s.length; i += n) out.push(s.slice(i, i + n));
  return out;
}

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
      {LETTER_ROWS.map(([row, color], i) => (
        <Text key={i} style={{ color }}>
          {row}
        </Text>
      ))}
    </>
  );

  if (compact) {
    return <Box style={{ flexDirection: 'column' }}>{letters}</Box>;
  }

  const segments = chunk(SNAKE_BODY, SEGMENT_SIZE);
  const brightIdx = tick % segments.length;

  return (
    <Box style={{ flexDirection: 'column' }}>
      {letters}
      <Text style={{ color: '#226677' }}>{HEAD_TOP}</Text>
      <Text style={{ color: '#1c8a9a' }}>
        {eyeOpen ? HEAD_MID_OPEN : HEAD_MID_BLINK}
      </Text>
      <Box style={{ flexDirection: 'row' }}>
        {segments.map((seg, i) => (
          <Text
            key={i}
            style={{ color: i === brightIdx ? SEG_BRIGHT : SEG_BASE }}
          >
            {seg}
          </Text>
        ))}
      </Box>
    </Box>
  );
};
