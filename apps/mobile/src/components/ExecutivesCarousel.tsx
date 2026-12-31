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
          onPress={() => router.navigate('/executives')}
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
            onPress={() => router.navigate('/executives')}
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

            {/* Smooth multi-stop gradient scrim (no hard blur edge) */}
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

            <View style={styles.meta}>
              <Text
                numberOfLines={3}
                style={[
                  styles.name,
                  { fontFamily: roofiTypography.fontFamily.display },
                ]}>
                {exec.name}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.role,
                  { fontFamily: roofiTypography.fontFamily.ui },
                ]}>
                {exec.role}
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
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '58%',
  },
  meta: {
    paddingHorizontal: roofiSpacing[3],
    paddingBottom: roofiSpacing[3],
    paddingTop: roofiSpacing[2],
    gap: 3,
  },
  name: {
    color: '#FFFFFF',
    fontSize: 13.5,
    lineHeight: 17,
    letterSpacing: -0.2,
  },
  role: {
    color: 'rgba(255, 255, 255, 0.76)',
    fontSize: 11.5,
    lineHeight: 15,
  },
  pressed: {
    opacity: 0.8,
  },
});
