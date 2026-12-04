import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SRC_EXECUTIVES } from '@/constants/executives';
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

        <Pressable
          onPress={() => router.push('/(app)/executives')}
          accessibilityRole="button"
          accessibilityLabel="See all SRC Executives"
          hitSlop={6}
          style={({ pressed }) => [
            styles.seeAllPill,
            {
              backgroundColor: theme.surfaceSubtle,
              borderColor: theme.border,
            },
            pressed && styles.pressed,
          ]}>
          <Text
            style={[
              styles.seeAll,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            See All
          </Text>
        </Pressable>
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
              contentPosition="top"
            />

            {/* Progressive blur stack over the lower portrait */}
            <BlurView
              intensity={18}
              tint="dark"
              style={styles.blurBandSoft}
              pointerEvents="none"
            />
            <BlurView
              intensity={34}
              tint="dark"
              style={styles.blurBandMedium}
              pointerEvents="none"
            />
            <BlurView
              intensity={52}
              tint="dark"
              style={styles.blurBandStrong}
              pointerEvents="none"
            />

            <LinearGradient
              colors={[
                'rgba(10, 12, 20, 0)',
                'rgba(10, 12, 20, 0.48)',
                'rgba(10, 12, 20, 0.88)',
              ]}
              locations={[0, 0.45, 1]}
              style={styles.scrim}
              pointerEvents="none"
            />

            <View style={styles.meta}>
              <Text
                numberOfLines={2}
                style={[
                  styles.role,
                  { fontFamily: roofiTypography.fontFamily.bodyBold },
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
  seeAllPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seeAll: {
    fontSize: 12,
  },
  strip: {
    paddingHorizontal: roofiSpacing[5],
    gap: roofiSpacing[3],
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: roofiRadii['2xl'],
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  blurBandSoft: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '48%',
  },
  blurBandMedium: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '34%',
  },
  blurBandStrong: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '20%',
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '56%',
  },
  meta: {
    padding: roofiSpacing[3],
    gap: 3,
  },
  role: {
    color: '#93C5FD',
    fontSize: 10.5,
    lineHeight: 14,
  },
  name: {
    color: '#FFFFFF',
    fontSize: 13,
    lineHeight: 17,
  },
  pressed: {
    opacity: 0.8,
  },
});
