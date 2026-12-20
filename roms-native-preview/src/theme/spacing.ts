/**
 * ROMS Native - Spacing Tokens
 *
 * Base unit: 4
 */

export const spacing = {
    none: 0,
  
    xs: 4,
    sm: 8,
    md: 12,
    base: 16,
    lg: 20,
    xl: 24,
    '2xl': 32,
    '3xl': 40,
    '4xl': 48,
    '5xl': 64,
    '6xl': 80,
  } as const;
  
  /**
   * Border radius tokens
   */
  export const radius = {
    none: 0,
    xs: 4,
    sm: 6,
    md: 8,
    base: 10,
    lg: 12,
    xl: 14,
    '2xl': 16,
    '3xl': 20,
    full: 9999,
  } as const;
  
  /**
   * Common layout dimensions
   */
  export const layout = {
    screenPaddingHorizontal: 20,
    screenPaddingVertical: 20,
  
    cardPadding: 16,
    cardGap: 16,
  
    sectionGap: 24,
    itemGap: 12,
  
    buttonHeight: 44,
    buttonHeightSmall: 36,
    buttonHeightLarge: 52,
  
    inputHeight: 48,
  
    headerHeight: 56,
    tabBarHeight: 64,
  
    iconSmall: 16,
    iconMedium: 20,
    iconLarge: 24,
  } as const;
  
  export type SpacingToken = keyof typeof spacing;
  export type RadiusToken = keyof typeof radius;