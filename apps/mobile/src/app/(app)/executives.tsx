import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ArrowRight, Users } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TopHeader } from '@/components/ui/TopHeader';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

interface Executive {
  name: string;
  role: string;
  image: number;
}

const SRC_EXECUTIVES: Executive[] = [
  {
    name: 'H.E. NANA ADU ASARE',
    role: 'S.R.C PRESIDENT',
    image: require('@/assets/images/executives/nana.jpeg'),
  },
  {
    name: 'RT. HON. EMPRESS SHADDAI MOLSON GATTOR',
    role: 'First female Speaker of Parliament of KsTU',
    image: require('@/assets/images/executives/empress.jpeg'),
  },
  {
    name: 'H.E. OHENE GYAMERAH EUGENE',
    role: 'S.R.C VICE PRESIDENT',
    image: require('@/assets/images/executives/ohene.jpeg'),
  },
  {
    name: 'HIS LORDSHIP OPOKU ACHEAMPONG NANA',
    role: 'S.R.C CHIEF JUSTICE',
    image: require('@/assets/images/executives/opoku.jpeg'),
  },
];

export default function ExecutivesScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const cardBg = isDark ? theme.surface : '#FFFFFF';
  const subtleBg = isDark ? theme.surfaceSubtle : '#F6F7F9';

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
        {/* Editorial Intro */}
        <View
          style={[
            styles.card,
            styles.introCard,
            { backgroundColor: cardBg, borderColor: theme.border },
          ]}>
          <View style={styles.introHeader}>
            <View
              style={[
                styles.introIconWrap,
                { backgroundColor: theme.personal.surface },
              ]}>
              <Users size={18} color={theme.primary} strokeWidth={1.8} />
            </View>
            <Text
              style={[
                styles.eyebrow,
                {
                  color: theme.mutedText,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              STUDENTS&apos; REPRESENTATIVE COUNCIL
            </Text>
          </View>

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
            campus life across Amakom and Adako Jachie campuses.
          </Text>
        </View>

        {/* Executives Grid */}
        <View style={styles.grid}>
          {SRC_EXECUTIVES.map((exec) => (
            <View
              key={exec.name}
              style={[
                styles.execCard,
                { backgroundColor: cardBg, borderColor: theme.border },
              ]}>
              <View
                style={[
                  styles.portraitWrap,
                  { backgroundColor: subtleBg, borderColor: theme.border },
                ]}>
                <Image
                  source={exec.image}
                  style={styles.portrait}
                  contentFit="cover"
                  contentPosition="top"
                  accessibilityLabel={`${exec.name} — ${exec.role}`}
                />
              </View>

              <View style={styles.execMeta}>
                <Text
                  style={[
                    styles.execRole,
                    {
                      color: theme.primary,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  {exec.role}
                </Text>
                <Text
                  style={[
                    styles.execName,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.display,
                    },
                  ]}>
                  {exec.name}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* About Link Card */}
        <Pressable
          onPress={() => router.push('/(app)/about')}
          style={({ pressed }) => [
            styles.card,
            styles.aboutCta,
            { backgroundColor: cardBg, borderColor: theme.border },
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
  card: {
    borderWidth: 1,
    borderRadius: roofiRadii['2xl'],
  },
  introCard: {
    padding: roofiSpacing[5],
    gap: roofiSpacing[2],
  },
  introHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
    marginBottom: 2,
  },
  introIconWrap: {
    width: 30,
    height: 30,
    borderRadius: roofiRadii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    fontSize: 10,
    letterSpacing: 0.9,
  },
  heading: {
    fontSize: 22,
    lineHeight: 27,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: roofiSpacing[3],
  },
  execCard: {
    width: '48%',
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: roofiRadii['2xl'],
    padding: roofiSpacing[3],
    gap: roofiSpacing[3],
  },
  portraitWrap: {
    width: '100%',
    aspectRatio: 4 / 5,
    borderRadius: roofiRadii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  portrait: {
    width: '100%',
    height: '100%',
  },
  execMeta: {
    gap: 4,
    paddingHorizontal: 2,
    paddingBottom: 2,
  },
  execRole: {
    fontSize: 11,
    lineHeight: 15,
  },
  execName: {
    fontSize: 13,
    lineHeight: 18,
  },
  aboutCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: roofiSpacing[3],
    padding: roofiSpacing[4],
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
