export { colors, statusColors } from './colors';
export { typography, fontSizes, fontWeights, lineHeights } from './typography';
export { spacing, borderRadius, borderWidth, shadowPresets } from './spacing';

import { colors, statusColors } from './colors';
import { typography, fontSizes, fontWeights, lineHeights } from './typography';
import { spacing, borderRadius, borderWidth, shadowPresets } from './spacing';

export const theme = {
  colors,
  statusColors,
  typography,
  fontSizes,
  fontWeights,
  lineHeights,
  spacing,
  borderRadius,
  borderWidth,
  shadowPresets,
} as const;

export type Theme = typeof theme;