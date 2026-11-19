import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import { BottomTabInset, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

export function FeaturePlaceholder({
  title,
  subtitle,
  description,
  endpointHint,
  hasTabBar = true,
  leftMode = 'menu',
}: {
  title: string;
  subtitle: string;
  description: string;
  endpointHint?: string;
  hasTabBar?: boolean;
  leftMode?: 'menu' | 'back';
}) {
  const theme = useTheme();

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top']}>
      <TopHeader title={title} subtitle={subtitle} leftMode={leftMode} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: hasTabBar ? BottomTabInset + 20 : 32 },
        ]}>
        <SurfaceCard>
          <Text
            style={[
              styles.heading,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            {title}
          </Text>
          <Text
            style={[
              styles.body,
              {
                color: theme.secondary,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            {description}
          </Text>
          {endpointHint ? (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: theme.personal.surface,
                  borderColor: theme.personal.edge,
                },
              ]}>
              <Text
                style={[
                  styles.badgeText,
                  {
                    color: theme.personal.ink,
                    fontFamily: roofiTypography.fontFamily.mono,
                  },
                ]}>
                {endpointHint}
              </Text>
            </View>
          ) : null}
        </SurfaceCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    padding: roofiSpacing[5],
    gap: roofiSpacing[4],
  },
  heading: {
    fontSize: 20,
    marginBottom: roofiSpacing[2],
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  badge: {
    alignSelf: 'flex-start',
    marginTop: roofiSpacing[4],
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: roofiSpacing[1],
    borderRadius: 9999,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 12,
  },
});
