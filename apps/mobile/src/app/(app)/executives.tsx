import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TopHeader } from '@/components/ui/TopHeader';
import { SRC_EXECUTIVES } from '@/constants/executives';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

export default function ExecutivesScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top', 'bottom']}>
      <TopHeader
        title="SRC Executives"
        subtitle="Kumasi Technical University"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {/* Borderless Editorial Header */}
        <View style={styles.intro}>
          <Text
            style={[
              styles.eyebrow,
              {
                color: theme.primary,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            STUDENTS&apos; REPRESENTATIVE COUNCIL
          </Text>
          <Text
            style={[
              styles.heading,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            Meet Your Leadership
          </Text>
          <Text
            style={[
              styles.subtitle,
              {
                color: theme.secondary,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            Elected student leaders championing welfare, representation, and
            campus life across Amakom and Adako Jachie.
          </Text>
        </View>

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

              <BlurView
                intensity={26}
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

              <View style={styles.execMeta}>
                <Text
                  numberOfLines={2}
                  style={[
                    styles.execRole,
                    { fontFamily: roofiTypography.fontFamily.bodyBold },
                  ]}>
                  {exec.role}
                </Text>
                <Text
                  numberOfLines={3}
                  style={[
                    styles.execName,
                    { fontFamily: roofiTypography.fontFamily.display },
                  ]}>
                  {exec.name}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Borderless About Link */}
        <Pressable
          onPress={() => router.push('/(app)/about')}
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
    </SafeAreaView>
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
  intro: {
    gap: roofiSpacing[1],
    paddingTop: roofiSpacing[1],
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 2,
  },
  heading: {
    fontSize: 28,
    lineHeight: 33,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: roofiSpacing[3],
  },
  execCard: {
    width: '48%',
    flexGrow: 1,
    aspectRatio: 3 / 4,
    borderRadius: roofiRadii['2xl'],
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  blurFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '30%',
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '56%',
  },
  execMeta: {
    padding: roofiSpacing[3],
    gap: 3,
  },
  execRole: {
    color: '#93C5FD',
    fontSize: 10.5,
    lineHeight: 14,
  },
  execName: {
    color: '#FFFFFF',
    fontSize: 13,
    lineHeight: 17,
  },
  aboutCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: roofiSpacing[3],
    padding: roofiSpacing[4],
    borderRadius: roofiRadii['2xl'],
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
