import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SRC_EXECUTIVES } from '@/constants/executives';
import { SeeAllButton } from '@/components/ui/SeeAllButton';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

const CARD_WIDTH = 176;
const CARD_HEIGHT = 232;

export function ExecutivesCarousel() {
  const theme = useTheme();

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeaderRow}>
        <Text
          style={[
            styles.sectionTitle,
            {
              color: theme.foreground,
              fontFamily: roofiTypography.fontFamily.display,
            },
          ]}>
          SRC Executives
        </Text>

        <SeeAllButton
          onPress={() => router.push('/(app)/executives')}
          accessibilityLabel="See all SRC Executives"
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}>
        {SRC_EXECUTIVES.map((exec) => (
          <Pressable
            key={exec.name}
            onPress={() => router.push('/(app)/executives')}
            accessibilityRole="button"
            accessibilityLabel={`${exec.name}, ${exec.role}`}
            style={({ pressed }) => [
              styles.card,
              {
                borderColor: theme.border,
                backgroundColor: theme.surfaceSubtle,
              },
              pressed && styles.pressed,
            ]}>
            <Image
              source={exec.image}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              contentPosition={exec.imagePosition ?? 'top'}
            />

            {/* Soft glass blur over the lower footer + smooth gradient scrim above it */}
            <BlurView
              intensity={28}
              tint="dark"
              style={styles.blurFooter}
              pointerEvents="none"
            />

            <LinearGradient
              colors={[
                'rgba(10, 12, 20, 0)',
                'rgba(10, 12, 20, 0.35)',
                'rgba(10, 12, 20, 0.72)',
                'rgba(10, 12, 20, 0.92)',
              ]}
              locations={[0, 0.38, 0.68, 1]}
              style={styles.scrim}
              pointerEvents="none"
            />

            <View style={styles.meta}>
              <Text
                numberOfLines={2}
                style={[
                  styles.role,
                  { fontFamily: roofiTypography.fontFamily.mono },
                ]}>
                {exec.role}
              </Text>
              <Text
                numberOfLines={2}
                style={[
                  styles.name,
                  { fontFamily: roofiTypography.fontFamily.display },
                ]}>
                {exec.name}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: roofiSpacing[1],
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[5],
    paddingVertical: roofiSpacing[2],
  },
  sectionTitle: {
    fontSize: 20,
  },
  strip: {
    paddingHorizontal: roofiSpacing[5],
    gap: roofiSpacing[3],
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: roofiRadii['2xl'],
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  blurFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '28%',
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '52%',
  },
  meta: {
    padding: roofiSpacing[3],
    gap: 3,
  },
  role: {
    color: '#93C5FD',
    fontSize: 11,
    lineHeight: 15,
  },
  name: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.8,
  },
});
