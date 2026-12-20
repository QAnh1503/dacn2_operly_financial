/**
 * ROMS Native - Color Tokens
 * Ported from roms-web/src/index.css
 */

export const colors = {
    // Brand
    brand: '#BB410B',
    brandDark: '#8E2F08',
    brandLight: '#E0611D',
    brandSoft: '#FFF0E8',
    brandMuted: '#FDECE1',
  
    // Background
    background: '#F7F5F2',
    surface: '#FFFFFF',
    surfaceSecondary: '#F1F3F4',
    surfaceMuted: '#F0EFED',
  
    // Text
    foreground: '#202427',
    text: '#1F1C1A',
    textSecondary: '#7A736C',
    textMuted: '#7D858A',
    textLight: '#9CA3A6',
    textOnBrand: '#FFFFFF',
  
    // Border
    border: '#E5E7E8',
    borderWarm: '#ECE7E1',
    borderStrong: '#D6D0C9',
    input: '#E5E7E8',
  
    // Status
    success: '#1B9B70',
    successDark: '#1E8A4C',
    successSoft: '#E5F6EC',
  
    warning: '#C88708',
    warningDark: '#B98304',
    warningSoft: '#FDF3D9',
  
    danger: '#D84949',
    dangerDark: '#D1372F',
    dangerSoft: '#FBE7E5',
  
    info: '#3B82F6',
    infoSoft: '#EFF6FF',
  
    // Dark surfaces
    ink: '#2C3032',
    dark: '#1A1714',
    darkSecondary: '#2A2521',
    darkCard: '#222831',
  
    // Neutral
    white: '#FFFFFF',
    black: '#000000',
    transparent: 'transparent',
  
    // Sidebar
    sidebarBackground: '#2C3032',
    sidebarText: '#C3C9CB',
    sidebarTextMuted: '#8F999D',
    sidebarActive: '#454A4D',
    sidebarAccent: '#FF7845',
  
    // Overlay
    overlay: 'rgba(0, 0, 0, 0.45)',
    overlayLight: 'rgba(0, 0, 0, 0.25)',
  
    // Shadows
    shadow: 'rgba(26, 23, 20, 0.06)',
    shadowStrong: 'rgba(26, 23, 20, 0.12)',
  } as const;
  
  export type ColorToken = keyof typeof colors;
  
  export type ColorValue = (typeof colors)[ColorToken];