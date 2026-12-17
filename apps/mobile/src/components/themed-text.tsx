import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return <Text style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style]} {...rest} />;
}

const styles = StyleSheet.create({
  small: {
    fontFamily: Fonts.sans,
    fontWeight: '400',
    fontSize: 13,
    lineHeight: 19,
  },
  smallBold: {
    fontFamily: Fonts.ui,
    fontSize: 13,
    lineHeight: 19,
  },
  default: {
    fontFamily: Fonts.sans,
    fontWeight: '400',
    fontSize: 16,
    lineHeight: 23,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: 34,
    lineHeight: 41,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: Fonts.display,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.2,
  },
  link: {
    fontFamily: Fonts.ui,
    lineHeight: 24,
    fontSize: 15,
  },
  linkPrimary: {
    fontFamily: Fonts.ui,
    lineHeight: 24,
    fontSize: 15,
    color: '#3c87f7',
  },
  code: {
    fontFamily: Fonts.mono,
    fontSize: 13,
    lineHeight: 18,
  },
});
