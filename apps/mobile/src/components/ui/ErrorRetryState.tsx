import { RefreshCw } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SrcMascot } from '@/components/ui/SrcMascot';
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

type Props = {
  message: string;
  onRetry: () => void;
};

export function ErrorRetryState({ message, onRetry }: Props) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <SrcMascot state="error" size="md" />
      <Text
        style={[
          styles.message,
          {
            color: theme.error,
            fontFamily: roofiTypography.fontFamily.body,
          },
        ]}>
        {message}
      </Text>
      <Pressable
        onPress={onRetry}
        style={({ pressed }) => [
          styles.retryBtn,
          { backgroundColor: brandPalette.ultramarineBlue },
          pressed && styles.pressed,
        ]}>
        <RefreshCw size={15} color="#FFFFFF" strokeWidth={2} />
        <Text
          style={[
            styles.retryText,
            { fontFamily: roofiTypography.fontFamily.bodyBold },
          ]}>
          Try Again
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: roofiSpacing[6],
    gap: roofiSpacing[4],
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: roofiSpacing[5],
    paddingVertical: 11,
    borderRadius: roofiRadii.pill,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  pressed: { opacity: 0.8 },
});
