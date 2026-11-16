import NetInfo from '@react-native-community/netinfo';
import { WifiOff } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

export function OfflineBanner() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const offline =
        state.isConnected === false || state.isInternetReachable === false;
      setIsOffline(offline);
    });
    return unsubscribe;
  }, []);

  if (!isOffline) return null;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.wrapper,
        { top: Math.max(insets.top, roofiSpacing[2]) + 4 },
      ]}>
      <View
        style={[
          styles.pill,
          {
            backgroundColor: theme.errorSurface,
            borderColor: theme.error,
          },
        ]}>
        <WifiOff size={14} color={theme.error} strokeWidth={2} />
        <Text
          style={[
            styles.text,
            {
              color: theme.error,
              fontFamily: roofiTypography.fontFamily.body,
            },
          ]}>
          No internet connection
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 800,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  text: {
    fontSize: 12,
  },
});
