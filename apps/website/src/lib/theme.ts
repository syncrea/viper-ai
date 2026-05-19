// Brand palette — exactly the values from the source static HTML (v1-terminal.jsx).
// This is the canonical product palette; the TUI should be adapted to match it.
export const theme = {
  bg: '#08090a',
  surface: '#0e1011',
  surfaceAlt: '#13161a',
  border: '#1f2227',
  borderStrong: '#2a2f36',
  text: '#d7dcd5',
  muted: '#6f7770',
  faint: '#3a403c',
  green: '#7FF06A',
  yellow: '#F5C518',
  accent: '#E8E12F',
} as const;

export const wordmarkGradient =
  'linear-gradient(95deg, #6FE85B 0%, #B6F23A 38%, #E8E12F 70%, #F5C518 100%)';

export const textGradient =
  'linear-gradient(95deg, #6FE85B 0%, #C5EF36 50%, #F5C518 100%)';
