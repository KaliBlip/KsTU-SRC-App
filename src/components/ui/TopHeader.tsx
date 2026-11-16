import { DrawerActions } from '@react-navigation/native';
import { router, useNavigation } from 'expo-router';
import { ChevronLeft, Menu } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

type TopHeaderProps = {
  title: string;
  subtitle?: string;
  /** 'menu' opens the flyout drawer; 'back' pops the stack; 'none' hides the left button. */
  leftMode?: 'menu' | 'back' | 'none';
  rightSlot?: ReactNode;
};

export function TopHeader({
  title,
  subtitle,
  leftMode = 'menu',
  rightSlot,
}: TopHeaderProps) {
  const theme = useTheme();
  const navigation = useNavigation();

  const handleLeftPress = () => {
    if (leftMode === 'menu') {
      navigation.dispatch(DrawerActions.openDrawer());
    } else if (leftMode === 'back') {
      router.back();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.leftGroup}>
        {leftMode !== 'none' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={leftMode === 'menu' ? 'Open menu' : 'Go back'}
            onPress={handleLeftPress}
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: theme.surfaceSubtle,
                borderColor: theme.border,
              },
              pressed && styles.pressed,
            ]}>
            {leftMode === 'menu' ? (
              <Menu size={19} color={theme.foreground} strokeWidth={1.8} />
            ) : (
              <ChevronLeft size={20} color={theme.foreground} strokeWidth={1.8} />
            )}
          </Pressable>
        ) : null}

        <View style={styles.titleStack}>
          {subtitle ? (
            <Text
              numberOfLines={1}
              style={[
                styles.subtitle,
                {
                  color: theme.secondary,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              {subtitle.toUpperCase()}
            </Text>
          ) : null}
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            {title}
          </Text>
        </View>
      </View>

      {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[2],
    paddingBottom: roofiSpacing[3],
    gap: roofiSpacing[3],
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
    flex: 1,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleStack: {
    flex: 1,
  },
  subtitle: {
    fontSize: roofiTypography.fontSize.caption,
    lineHeight: roofiTypography.lineHeight.caption,
    letterSpacing: 0.8,
  },
  title: {
    fontSize: roofiTypography.fontSize.screenTitle,
    lineHeight: roofiTypography.lineHeight.screenTitle,
    letterSpacing: -0.3,
  },
  rightSlot: {
    flexShrink: 0,
  },
  pressed: {
    opacity: 0.72,
  },
});
