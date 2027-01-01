import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowRight } from '@/components/ui/icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TopHeader } from '@/components/ui/TopHeader';
import { SRC_EXECUTIVES } from '@/constants/executives';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useScrollHeader } from '@/hooks/use-scroll-header';
import { useTheme } from '@/theme/useTheme';

export default function ExecutivesScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { topInset } = useScrollHeader();

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader floating title="SRC Executives" />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topInset, paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Borderless Full-Bleed Executives Grid */}
        <View style={styles.grid}>
          {SRC_EXECUTIVES.map((exec) => (
            <View
              key={exec.name}
              style={[
                styles.execCard,
                { backgroundColor: theme.surfaceSubtle },
              ]}>
              <Image
                source={exec.image}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                contentPosition={exec.imagePosition ?? 'top'}
                accessibilityLabel={`${exec.name} — ${exec.role}`}
              />

              <LinearGradient
                colors={[
                  'rgba(8, 10, 18, 0)',
                  'rgba(8, 10, 18, 0.14)',
                  'rgba(8, 10, 18, 0.56)',
                  'rgba(8, 10, 18, 0.86)',
                  'rgba(8, 10, 18, 0.96)',
                ]}
                locations={[0, 0.28, 0.56, 0.82, 1]}
                style={styles.scrim}
                pointerEvents="none"
              />

              <View style={styles.execMeta}>
                <Text
                  numberOfLines={3}
                  style={[
                    styles.execName,
                    { fontFamily: roofiTypography.fontFamily.display },
                  ]}>
                  {exec.name}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.execRole,
                    { fontFamily: roofiTypography.fontFamily.ui },
                  ]}>
                  {exec.role}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Borderless About Link */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="About KsTU SRC"
          onPress={() => router.navigate('/about')}
          style={({ pressed }) => [
            styles.aboutCta,
            { backgroundColor: theme.surfaceSubtle },
            pressed && styles.pressed,
          ]}>
          <View style={styles.aboutCtaCopy}>
            <Text
              style={[
                styles.aboutCtaTitle,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              About KsTU SRC
            </Text>
            <Text
              style={[
                styles.aboutCtaSub,
                {
                  color: theme.secondary,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              View office hours, official portals, and governance documents
            </Text>
          </View>
          <ArrowRight size={17} color={theme.mutedText} strokeWidth={1.8} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[3],
    paddingBottom: roofiSpacing[10],
    gap: roofiSpacing[5],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: roofiSpacing[3],
  },
  execCard: {
    width: '48%',
    aspectRatio: 3 / 4,
    borderRadius: roofiRadii['2xl'],
    borderCurve: 'continuous',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '58%',
  },
  execMeta: {
    paddingHorizontal: roofiSpacing[3],
    paddingBottom: roofiSpacing[3],
    paddingTop: roofiSpacing[2],
    gap: 3,
  },
  execName: {
    color: '#FFFFFF',
    fontSize: 13.5,
    lineHeight: 17,
    letterSpacing: -0.2,
  },
  execRole: {
    color: 'rgba(255, 255, 255, 0.76)',
    fontSize: 11.5,
    lineHeight: 15,
  },
  aboutCta: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: roofiSpacing[3],
    padding: roofiSpacing[4],
    borderRadius: roofiRadii['2xl'],
    borderCurve: 'continuous',
  },
  aboutCtaCopy: {
    flex: 1,
    gap: 2,
  },
  aboutCtaTitle: {
    fontSize: 14,
  },
  aboutCtaSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  pressed: {
    opacity: 0.72,
  },
});
