import { Platform, ViewStyle } from 'react-native';

export const colors = {
  bg: '#FFFFFF',
  bgAlt: '#F7F7F5',
  text: '#171717',
  textMuted: '#777777',
  primary: '#171717',
  onPrimary: '#FFFFFF',
  coral: '#E87979',
  card: '#FFFFFF',
  border: '#EAEAEA',
  success: '#27966F',
  warning: '#D99A43',
  error: '#D9534F',
  info: '#3F6FB5',
  chip: '#F0F0EE',
  overlay: 'rgba(0,0,0,0.45)',
};

/** 8-point spacing system (FRD 15.4) */
export const space = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32 };

/** Widest the phone layout grows on large screens. */
export const APP_MAX_WIDTH = 480;

export const radius = { sm: 10, md: 16, lg: 20, xl: 28, pill: 999 };

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const shadow: ViewStyle = Platform.select<ViewStyle>({
  android: { elevation: 2 },
  default: { boxShadow: '0px 6px 18px rgba(23,23,23,0.07)' },
}) as ViewStyle;
