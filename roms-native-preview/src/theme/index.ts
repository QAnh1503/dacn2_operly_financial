import { colors } from './colors';
import { spacing, radius, layout } from './spacing';
import {
  typography,
  fontSize,
  fontWeight,
  lineHeight,
} from './typography';

export { colors };
export { spacing, radius, layout };
export {
  typography,
  fontSize,
  fontWeight,
  lineHeight,
};

export const theme = {
  colors,
  spacing,
  radius,
  layout,
  typography,
  fontSize,
  fontWeight,
  lineHeight,
} as const;

export type AppTheme = typeof theme;

export default theme;