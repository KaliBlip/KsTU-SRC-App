/**
 * KsTU SRC mobile design system — Apple HIG–aligned typography & spacing:
 * - Primary Display & UI Voice: Oceanwide Semibold (+ Oblique)
 * - Long-form Body & Reading Copy: Native System Sans (SF Pro Text on iOS / Roboto on Android)
 * - Technical Metadata & Counters: Spline Sans Mono (Regular, Medium, SemiBold, Bold, Italic)
 * - Dominant Ultramarine Blue: #3670FF
 * - Dominant Chinese Black:    #171717
 * - Bright Gray Neutral:       #EFEFEF
 * - Golden Accent:             #F9D601
 * 4-point spacing grid, 44pt minimum touch targets, continuous rounded surfaces,
 * Liquid Glass / translucent bars, and hairline separators.
 */

import '@/global.css';

import { Platform } from 'react-native';
import { Easing } from 'react-native-reanimated';

export const brandPalette = {
  ultramarineBlue: '#3670FF',
  chineseBlack: '#171717',
  brightGray: '#EFEFEF',
  golden: '#F9D601',
} as const;

export const roofiThemes = {
  light: {
    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceSubtle: '#EFEFEF',
    surfaceRaised: '#FFFFFF',
    foreground: '#171717',
    secondary: '#52525B',
    mutedText: '#8E8E93',
    border: '#E2E4E9',
    divider: '#E2E4E9',
    primary: '#3670FF',
    primaryPressed: '#2458DB',
    accent: '#F9D601',
    onPrimary: '#FFFFFF',
    onAccent: '#171717',
    muted: '#EFEFEF',
    success: '#1FB26B',
    successSurface: '#EAF7EF',
    error: '#DC2626',
    errorSurface: '#FEF2F2',
    warning: '#9A7B00',
    warningSurface: '#FFF9D6',
    personal: {
      surface: '#EBF1FF',
      tint: '#EBF1FF',
      ink: '#1E4CE0',
      edge: '#3670FF',
    },
    company: {
      surface: '#EAF7EF',
      tint: '#EAF7EF',
      ink: '#166534',
      edge: '#1FB26B',
    },
    group: {
      surface: '#EFEFEF',
      tint: '#EFEFEF',
      ink: '#171717',
      edge: '#52525B',
    },
    gold: {
      surface: '#FFF9D6',
      tint: '#FFF9D6',
      ink: '#7A6200',
      edge: '#F9D601',
    },
    sage: {
      surface: '#EAF7EF',
      tint: '#EAF7EF',
      ink: '#166534',
      edge: '#1FB26B',
    },
    // Semantic aliases
    text: '#171717',
    textSecondary: '#52525B',
    textMuted: '#8E8E93',
    backgroundElement: '#EFEFEF',
    backgroundSelected: '#3670FF',
    primarySoft: '#EBF1FF',
    primaryText: '#1E4CE0',
    sageSoft: '#EAF7EF',
    sageText: '#166534',
    amber: '#7A6200',
    amberSoft: '#FFF9D6',
    blue: '#3670FF',
    blueSoft: '#EBF1FF',
    iconBg: '#EFEFEF',
  },
  dark: {
    background: '#171717',
    surface: '#1F2024',
    surfaceSubtle: '#27292E',
    surfaceRaised: '#2E3036',
    foreground: '#EFEFEF',
    secondary: '#B4B6BE',
    mutedText: '#8E9099',
    border: '#32353D',
    divider: '#2A2C33',
    primary: '#3670FF',
    primaryPressed: '#5B8BFF',
    accent: '#F9D601',
    onPrimary: '#FFFFFF',
    onAccent: '#171717',
    muted: '#27292E',
    success: '#65C98A',
    successSurface: '#173222',
    error: '#FF7777',
    errorSurface: '#3A1D20',
    warning: '#F9D601',
    warningSurface: '#332D12',
    personal: {
      surface: '#1B2848',
      tint: '#1B2848',
      ink: '#8AB0FF',
      edge: '#3670FF',
    },
    company: {
      surface: '#173222',
      tint: '#173222',
      ink: '#91E0AC',
      edge: '#65C98A',
    },
    group: {
      surface: '#27292E',
      tint: '#27292E',
      ink: '#EFEFEF',
      edge: '#8E9099',
    },
    gold: {
      surface: '#332D12',
      tint: '#332D12',
      ink: '#F9D601',
      edge: '#F9D601',
    },
    sage: {
      surface: '#173222',
      tint: '#173222',
      ink: '#91E0AC',
      edge: '#65C98A',
    },
    // Semantic aliases
    text: '#EFEFEF',
    textSecondary: '#B4B6BE',
    textMuted: '#8E9099',
    backgroundElement: '#27292E',
    backgroundSelected: '#3670FF',
    primarySoft: '#1B2848',
    primaryText: '#8AB0FF',
    sageSoft: '#173222',
    sageText: '#91E0AC',
    amber: '#F9D601',
    amberSoft: '#332D12',
    blue: '#3670FF',
    blueSoft: '#1B2848',
    iconBg: '#27292E',
  },
} as const;

export const roofiSpacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const roofiRadii = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 24,
  frame: 40,
  pill: 9999,
} as const;

export const roofiTypography = {
  fontFamily: {
    display: 'Oceanwide-Semibold',
    displayMedium: 'Oceanwide-Semibold',
    displayItalic: 'Oceanwide-SemiboldOblique',
    ui: 'Oceanwide-Semibold',
    /** Native OS sans (SF Pro Text on iOS / Roboto on Android) for legible multi-line body copy. */
    body: undefined as string | undefined,
    bodyMedium: undefined as string | undefined,
    bodyBold: 'Oceanwide-Semibold',
    bodyHeavy: 'Oceanwide-Semibold',
    mono: 'SplineSansMono-Medium',
    monoRegular: 'SplineSansMono-Regular',
    monoBold: 'SplineSansMono-SemiBold',
    monoItalic: 'SplineSansMono-Italic',
  },
  fontSize: {
    caption: 11,
    label: 12,
    button: 14,
    body: 15,
    price: 17,
    screenTitle: 22,
    stat: 28,
    displayM: 34,
    displayL: 44,
    displayXL: 56,
  },
  lineHeight: {
    caption: 15,
    label: 17,
    button: 20,
    body: 22,
    price: 22,
    screenTitle: 28,
    stat: 34,
    displayM: 40,
    displayL: 50,
    displayXL: 62,
  },
  /** Apple Human Interface Guidelines Dynamic Type reference scale (pt). */
  hig: {
    largeTitle: { fontSize: 34, lineHeight: 41, letterSpacing: -0.4 },
    title1: { fontSize: 28, lineHeight: 34, letterSpacing: -0.3 },
    title2: { fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
    title3: { fontSize: 20, lineHeight: 25, letterSpacing: -0.1 },
    headline: { fontSize: 17, lineHeight: 22 },
    body: { fontSize: 16, lineHeight: 24 },
    callout: { fontSize: 15, lineHeight: 22 },
    subhead: { fontSize: 14, lineHeight: 20 },
    footnote: { fontSize: 13, lineHeight: 18 },
    caption1: { fontSize: 12, lineHeight: 16 },
    caption2: { fontSize: 11, lineHeight: 15 },
  },
  fontWeight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    heavy: '900',
  },
} as const;

export const roofiNavigation = {
  background: '#171717',
  foreground: '#FFFFFF',
  inactive: '#9A9AA2',
  activeSurface: '#3670FF',
} as const;

export const roofiMotion = {
  easeOut: Easing.bezier(0.23, 1, 0.32, 1),
  easeInOut: Easing.bezier(0.77, 0, 0.175, 1),
  easeDrawer: Easing.bezier(0.32, 0.72, 0, 1),
  duration: {
    press: 160,
    popover: 180,
    modal: 220,
    drawer: 280,
  },
  // Reanimated 4.7.1 SpringConfig uses `{ duration, dampingRatio }` (mutually exclusive with `{ stiffness, damping }`)
  spring: {
    duration: 500,
    dampingRatio: 0.8,
  },
} as const;

export const Colors = roofiThemes;

export type ThemeColor =
  | 'background'
  | 'surface'
  | 'surfaceSubtle'
  | 'surfaceRaised'
  | 'foreground'
  | 'secondary'
  | 'mutedText'
  | 'border'
  | 'divider'
  | 'primary'
  | 'primaryPressed'
  | 'accent'
  | 'onPrimary'
  | 'onAccent'
  | 'muted'
  | 'success'
  | 'successSurface'
  | 'error'
  | 'errorSurface'
  | 'warning'
  | 'warningSurface'
  | 'text'
  | 'textSecondary'
  | 'textMuted'
  | 'backgroundElement'
  | 'backgroundSelected'
  | 'primarySoft'
  | 'primaryText'
  | 'sageSoft'
  | 'sageText'
  | 'amber'
  | 'amberSoft'
  | 'blue'
  | 'blueSoft'
  | 'iconBg';

export const Fonts = {
  sans: roofiTypography.fontFamily.body,
  sansMedium: roofiTypography.fontFamily.bodyMedium,
  sansBold: roofiTypography.fontFamily.bodyBold,
  sansHeavy: roofiTypography.fontFamily.bodyHeavy,
  ui: roofiTypography.fontFamily.ui,
  display: roofiTypography.fontFamily.display,
  displayMedium: roofiTypography.fontFamily.displayMedium,
  displayItalic: roofiTypography.fontFamily.displayItalic,
  serif: roofiTypography.fontFamily.display,
  rounded: roofiTypography.fontFamily.display,
  mono: roofiTypography.fontFamily.mono,
  monoRegular: roofiTypography.fontFamily.monoRegular,
  monoBold: roofiTypography.fontFamily.monoBold,
  monoItalic: roofiTypography.fontFamily.monoItalic,
};

export const Spacing = {
  half: 2,
  one: roofiSpacing[1],
  two: roofiSpacing[2],
  three: roofiSpacing[4],
  four: roofiSpacing[5],
  five: roofiSpacing[6],
  six: roofiSpacing[16],
} as const;

export const Radii = {
  xs: roofiRadii.md,
  sm: roofiRadii.lg,
  md: roofiRadii.xl,
  lg: roofiRadii['2xl'],
  xl: 26,
  pill: roofiRadii.pill,
} as const;

export const CardShadow = Platform.select({
  ios: {
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
  },
  android: {
    elevation: 2,
  },
  default: {
    boxShadow: '0px 4px 12px rgba(23, 23, 23, 0.05)',
  },
});

export const BottomTabInset =
  Platform.select({ ios: 86, android: 92, web: 96 }) ?? 88;
export const MaxContentWidth = 800;
