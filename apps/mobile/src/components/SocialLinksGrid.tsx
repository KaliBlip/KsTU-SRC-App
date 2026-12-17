import * as WebBrowser from 'expo-web-browser';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';

import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

type SocialItem = {
  id: 'instagram' | 'facebook' | 'tiktok' | 'x';
  label: string;
  url: string;
  tint: string;
};

const SOCIAL_LINKS: SocialItem[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/src_kstu?rpxt=Mjh2eXR3Z2Z2c24z&utm_source=qr',
    tint: '#E1306C',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/profile.php?id=61593941234286&mibextid=wwXIfr&mibextid=wwXIfr',
    tint: '#1877F2',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    url: 'https://www.tiktok.com/@src.kstu?_r=1&_t=ZS-9BN4z3cJuxq',
    tint: '#FE2C55',
  },
  {
    id: 'x',
    label: 'X',
    url: 'https://x.com/src_kstu?s=11',
    tint: '#171717',
  },
];

function SocialIcon({ id, color }: { id: SocialItem['id']; color: string }) {
  switch (id) {
    case 'instagram':
      return (
        <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
          <Rect
            x={2.5}
            y={2.5}
            width={19}
            height={19}
            rx={5.5}
            stroke={color}
            strokeWidth={2}
          />
          <Circle cx={12} cy={12} r={4.2} stroke={color} strokeWidth={2} />
          <Circle cx={17.5} cy={6.5} r={1.2} fill={color} />
        </Svg>
      );
    case 'facebook':
      return (
        <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
          <Path
            d="M14 13.5H16.5L17.5 9.5H14V7.5C14 6.47 14 5.5 16 5.5H17.5V2.14C17.174 2.097 15.943 2 14.643 2C11.928 2 10 3.657 10 6.7V9.5H7V13.5H10V22H14V13.5Z"
            fill={color}
          />
        </Svg>
      );
    case 'tiktok':
      return (
        <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
          <Path
            d="M16.6 5.82C15.92 5.04 15.54 4.04 15.54 3H12.45V15.4C12.43 16.74 11.34 17.82 10 17.82C8.65 17.82 7.56 16.72 7.56 15.38C7.56 13.78 9.1 12.58 10.68 13.06V9.91C7.35 9.47 4.44 12.06 4.44 15.38C4.44 18.71 7.18 21 10 21C13.06 21 15.55 18.51 15.55 15.44V9.01C16.78 9.89 18.29 10.41 19.91 10.41V7.31C19.91 7.31 18.03 7.4 16.6 5.82Z"
            fill={color}
          />
        </Svg>
      );
    case 'x':
      return (
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path
            d="M18.244 2.25H21.552L14.325 10.51L22.827 21.75H16.17L10.956 14.933L4.99 21.75H1.68L9.41 12.915L1.254 2.25H8.08L12.793 8.481L18.244 2.25ZM17.083 19.77H18.916L7.084 4.126H5.117L17.083 19.77Z"
            fill={color}
          />
        </Svg>
      );
  }
}

export function SocialLinksGrid({
  onOpenLink,
}: {
  onOpenLink?: () => void;
}) {
  const theme = useTheme();

  return (
    <View style={styles.section}>
      <Text
        style={[
          styles.sectionTitle,
          {
            color: theme.mutedText,
            fontFamily: roofiTypography.fontFamily.mono,
          },
        ]}>
        CONNECT WITH SRC
      </Text>

      <View style={styles.grid}>
        {SOCIAL_LINKS.map((item) => {
          const iconColor =
            item.id === 'x' ? theme.foreground : item.tint;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`Open ${item.label}`}
              onPress={() => {
                onOpenLink?.();
                void WebBrowser.openBrowserAsync(item.url);
              }}
              style={({ pressed }) => [
                styles.tile,
                {
                  backgroundColor: theme.surfaceSubtle,
                },
                pressed && styles.pressed,
              ]}>
              <SocialIcon id={item.id} color={iconColor} />
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.ui,
                  },
                ]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: roofiSpacing[3],
    gap: roofiSpacing[2],
  },
  sectionTitle: {
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.7,
    paddingHorizontal: roofiSpacing[1],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: roofiSpacing[2],
  },
  tile: {
    width: '48%',
    flexGrow: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 10,
    borderRadius: roofiRadii.xl,
    borderCurve: 'continuous',
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.72,
  },
});
