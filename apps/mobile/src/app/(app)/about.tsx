import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  Bell,
  BookOpen,
  Building2,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  HeartHandshake,
  Mail,
  MapPin,
  Scale,
  ShieldCheck,
} from 'lucide-react-native';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SocialLinksGrid } from '@/components/SocialLinksGrid';
import { SrcMascot } from '@/components/ui/SrcMascot';
import { TopHeader } from '@/components/ui/TopHeader';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

const SRC_AVATAR = require('@/assets/images/src-avatar.jpg');

const CAPABILITIES = [
  {
    icon: Bell,
    title: 'Official Notices',
    caption: 'Verified council briefings & campus updates',
  },
  {
    icon: HeartHandshake,
    title: 'Welfare & Support',
    caption: 'Scholarships, SIC claims & ready-to-print PDFs',
  },
  {
    icon: BookOpen,
    title: 'Academic Library',
    caption: 'Past questions, handbooks & legal texts',
  },
  {
    icon: MapPin,
    title: 'Campus Map',
    caption: 'Adako Jachie & Amakom building directory',
  },
] as const;

const OFFICIAL_LINKS = [
  {
    title: 'KsTU Official Website',
    subtitle: 'kstu.edu.gh',
    url: 'https://kstu.edu.gh',
    icon: Globe,
    tone: 'blue' as const,
  },
  {
    title: 'KsTU Student Portal',
    subtitle: 'student.kstu.edu.gh',
    url: 'https://student.kstu.edu.gh/login',
    icon: ShieldCheck,
    tone: 'sage' as const,
  },
  {
    title: 'Virtual Classroom (V-Class)',
    subtitle: 'vclass.kstu.edu.gh',
    url: 'https://vclass.kstu.edu.gh',
    icon: GraduationCap,
    tone: 'gold' as const,
  },
  {
    title: 'SRC Web Portal',
    subtitle: 'src-kstu.com',
    url: 'https://src-kstu.com',
    icon: Building2,
    tone: 'neutral' as const,
  },
];

export default function AboutScreen() {
  const theme = useTheme();
  const router = useRouter();
  const version = Constants.expoConfig?.version ?? '1.3.0';
  const buildNumber =
    Constants.expoConfig?.ios?.buildNumber ??
    String(Constants.expoConfig?.android?.versionCode ?? '1');

  const isDark = theme.scheme === 'dark';
  const cardBg = isDark ? theme.surface : '#FFFFFF';
  const subtleBg = isDark ? theme.surfaceSubtle : '#F6F7F9';

  const getToneStyle = (tone: (typeof OFFICIAL_LINKS)[number]['tone']) => {
    switch (tone) {
      case 'blue':
        return { bg: theme.personal.surface, fg: theme.primary };
      case 'sage':
        return { bg: theme.sage.surface, fg: theme.sage.ink };
      case 'gold':
        return { bg: theme.gold.surface, fg: theme.gold.ink };
      default:
        return { bg: subtleBg, fg: theme.secondary };
    }
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top', 'bottom']}>
      <TopHeader title="About KsTU SRC" subtitle="Kumasi Technical University" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {/* Calm Editorial Identity Header */}
        <View
          style={[
            styles.card,
            styles.identityCard,
            { backgroundColor: cardBg, borderColor: theme.border },
          ]}>
          <View style={styles.identityTop}>
            <Image
              source={SRC_AVATAR}
              style={[styles.crest, { borderColor: theme.border }]}
              contentFit="cover"
            />
            <View style={styles.identityMeta}>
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
              <Text
                style={[
                  styles.appName,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                KsTU SRC Connect
              </Text>
              <View style={styles.metaPillRow}>
                <View
                  style={[
                    styles.versionChip,
                    { backgroundColor: subtleBg, borderColor: theme.border },
                  ]}>
                  <Text
                    style={[
                      styles.versionChipText,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.mono,
                      },
                    ]}>
                    v{version} ({buildNumber})
                  </Text>
                </View>
                <Text
                  style={[
                    styles.motto,
                    {
                      color: theme.mutedText,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  Students First
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.divider }]} />

          <Text
            style={[
              styles.mission,
              {
                color: theme.secondary,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            The official digital companion of the Kumasi Technical University
            SRC — built to give every student clear access to council notices,
            welfare scholarships, insurance claims, study resources, and campus
            navigation in one quiet, reliable place.
          </Text>

          <View
            style={[
              styles.companionBox,
              { backgroundColor: subtleBg, borderColor: theme.border },
            ]}>
            <SrcMascot state="guide" size={68} hideHalo />
            <View style={styles.companionCopy}>
              <Text
                style={[
                  styles.companionTitle,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                Meet Your SRC Assistant
              </Text>
              <Text
                style={[
                  styles.companionSub,
                  {
                    color: theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Tap to wave hello — here to guide you through welfare forms,
                notices, and campus resources.
              </Text>
            </View>
          </View>
        </View>

        {/* What You Can Do */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            WHAT&apos;S INSIDE
          </Text>
          <View style={styles.capGrid}>
            {CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <View
                  key={item.title}
                  style={[
                    styles.capCard,
                    { backgroundColor: cardBg, borderColor: theme.border },
                  ]}>
                  <View
                    style={[styles.capIconWrap, { backgroundColor: subtleBg }]}>
                    <Icon size={17} color={theme.foreground} strokeWidth={1.7} />
                  </View>
                  <Text
                    style={[
                      styles.capTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    {item.title}
                  </Text>
                  <Text
                    style={[
                      styles.capCaption,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {item.caption}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* SRC Office & Support Hours */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            SRC SECRETARIAT &amp; SUPPORT
          </Text>
          <View
            style={[
              styles.card,
              styles.listCard,
              { backgroundColor: cardBg, borderColor: theme.border },
            ]}>
            <View style={styles.infoRow}>
              <View style={[styles.rowIcon, { backgroundColor: subtleBg }]}>
                <MapPin size={16} color={theme.secondary} strokeWidth={1.8} />
              </View>
              <View style={styles.rowBody}>
                <Text
                  style={[
                    styles.rowTitle,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  SRC Secretariat Complex
                </Text>
                <Text
                  style={[
                    styles.rowSub,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  Amakom Main Campus · Kumasi, Ashanti Region
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.divider }]} />

            <View style={styles.infoRow}>
              <View style={[styles.rowIcon, { backgroundColor: subtleBg }]}>
                <Clock size={16} color={theme.secondary} strokeWidth={1.8} />
              </View>
              <View style={styles.rowBody}>
                <Text
                  style={[
                    styles.rowTitle,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  Office Hours
                </Text>
                <Text
                  style={[
                    styles.rowSub,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  Monday – Friday · 8:30 AM – 4:30 PM GMT
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.divider }]} />

            <Pressable
              onPress={() => void Linking.openURL('mailto:src@kstu.edu.gh')}
              style={({ pressed }) => [
                styles.infoRow,
                pressed && styles.pressed,
              ]}>
              <View style={[styles.rowIcon, { backgroundColor: subtleBg }]}>
                <Mail size={16} color={theme.primary} strokeWidth={1.8} />
              </View>
              <View style={styles.rowBody}>
                <Text
                  style={[
                    styles.rowTitle,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  Student Support Email
                </Text>
                <Text
                  style={[
                    styles.rowSub,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  src@kstu.edu.gh
                </Text>
              </View>
              <ExternalLink size={15} color={theme.mutedText} />
            </Pressable>
          </View>
        </View>

        {/* Official University & SRC Links */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            OFFICIAL PORTALS
          </Text>
          <View
            style={[
              styles.card,
              styles.listCard,
              { backgroundColor: cardBg, borderColor: theme.border },
            ]}>
            {OFFICIAL_LINKS.map((link, idx) => {
              const Icon = link.icon;
              const tone = getToneStyle(link.tone);
              return (
                <View key={link.url}>
                  <Pressable
                    onPress={() => void WebBrowser.openBrowserAsync(link.url)}
                    style={({ pressed }) => [
                      styles.infoRow,
                      pressed && styles.pressed,
                    ]}>
                    <View style={[styles.rowIcon, { backgroundColor: tone.bg }]}>
                      <Icon size={17} color={tone.fg} strokeWidth={1.8} />
                    </View>
                    <View style={styles.rowBody}>
                      <Text
                        style={[
                          styles.rowTitle,
                          {
                            color: theme.foreground,
                            fontFamily: roofiTypography.fontFamily.bodyBold,
                          },
                        ]}>
                        {link.title}
                      </Text>
                      <Text
                        style={[
                          styles.rowSub,
                          {
                            color: theme.mutedText,
                            fontFamily: roofiTypography.fontFamily.body,
                          },
                        ]}>
                        {link.subtitle}
                      </Text>
                    </View>
                    <ExternalLink size={15} color={theme.mutedText} />
                  </Pressable>
                  {idx < OFFICIAL_LINKS.length - 1 ? (
                    <View
                      style={[
                        styles.divider,
                        { backgroundColor: theme.divider },
                      ]}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>

        {/* Governance & Legal Quick Access */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            GOVERNANCE &amp; PRIVACY
          </Text>
          <View
            style={[
              styles.card,
              styles.listCard,
              { backgroundColor: cardBg, borderColor: theme.border },
            ]}>
            <Pressable
              onPress={() => router.push('/(app)/(resources)/legal')}
              style={({ pressed }) => [
                styles.infoRow,
                pressed && styles.pressed,
              ]}>
              <View style={[styles.rowIcon, { backgroundColor: subtleBg }]}>
                <Scale size={16} color={theme.secondary} strokeWidth={1.8} />
              </View>
              <View style={styles.rowBody}>
                <Text
                  style={[
                    styles.rowTitle,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  SRC Constitution &amp; Handbooks
                </Text>
                <Text
                  style={[
                    styles.rowSub,
                    {
                      color: theme.mutedText,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  Read official legal documents in-app
                </Text>
              </View>
              <ExternalLink size={15} color={theme.mutedText} />
            </Pressable>

            <View style={[styles.divider, { backgroundColor: theme.divider }]} />

            <Pressable
              onPress={() =>
                void WebBrowser.openBrowserAsync('https://src-kstu.com/privacy')
              }
              style={({ pressed }) => [
                styles.infoRow,
                pressed && styles.pressed,
              ]}>
              <View style={[styles.rowIcon, { backgroundColor: subtleBg }]}>
                <FileText size={16} color={theme.secondary} strokeWidth={1.8} />
              </View>
              <View style={styles.rowBody}>
                <Text
                  style={[
                    styles.rowTitle,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  Privacy Policy &amp; Data Protection
                </Text>
                <Text
                  style={[
                    styles.rowSub,
                    {
                      color: theme.mutedText,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  How student records and applications are protected
                </Text>
              </View>
              <ExternalLink size={15} color={theme.mutedText} />
            </Pressable>
          </View>
        </View>

        {/* Official Social Channels */}
        <View
          style={[
            styles.card,
            styles.socialCard,
            { backgroundColor: cardBg, borderColor: theme.border },
          ]}>
          <SocialLinksGrid />
        </View>

        {/* Quiet Footer */}
        <View style={styles.footer}>
          <Text
            style={[
              styles.footerText,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            © {new Date().getFullYear()} Kumasi Technical University SRC
          </Text>
          <Text
            style={[
              styles.footerSub,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            Built for KsTU students across Amakom &amp; Adako Jachie campuses
          </Text>
        </View>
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
    gap: roofiSpacing[6],
  },
  card: {
    borderWidth: 1,
    borderRadius: roofiRadii['2xl'],
  },
  identityCard: {
    padding: roofiSpacing[5],
    gap: roofiSpacing[4],
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[4],
  },
  crest: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
  },
  identityMeta: {
    flex: 1,
    gap: 4,
  },
  eyebrow: {
    fontSize: 10,
    letterSpacing: 0.9,
  },
  appName: {
    fontSize: 20,
    lineHeight: 24,
  },
  metaPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
    marginTop: 2,
  },
  versionChip: {
    paddingHorizontal: roofiSpacing[2],
    paddingVertical: 2,
    borderRadius: roofiRadii.md,
    borderWidth: 1,
  },
  versionChipText: {
    fontSize: 11,
  },
  motto: {
    fontSize: 12,
  },
  mission: {
    fontSize: 14,
    lineHeight: 22,
  },
  companionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: roofiSpacing[2],
    borderRadius: roofiRadii.xl,
    borderWidth: 1,
  },
  companionCopy: {
    flex: 1,
    gap: 2,
  },
  companionTitle: {
    fontSize: 13,
  },
  companionSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  sectionBlock: {
    gap: roofiSpacing[2],
  },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: 0.9,
    paddingHorizontal: roofiSpacing[1],
  },
  capGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: roofiSpacing[3],
  },
  capCard: {
    width: '48%',
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: roofiRadii.xl,
    padding: roofiSpacing[4],
    gap: roofiSpacing[2],
  },
  capIconWrap: {
    width: 34,
    height: 34,
    borderRadius: roofiRadii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  capTitle: {
    fontSize: 14,
  },
  capCaption: {
    fontSize: 12,
    lineHeight: 17,
  },
  listCard: {
    paddingHorizontal: roofiSpacing[4],
    paddingVertical: roofiSpacing[1],
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
    paddingVertical: roofiSpacing[3],
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: roofiRadii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 14,
  },
  rowSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  divider: {
    height: 1,
  },
  socialCard: {
    padding: roofiSpacing[4],
  },
  footer: {
    alignItems: 'center',
    gap: 4,
    paddingTop: roofiSpacing[1],
    paddingBottom: roofiSpacing[4],
  },
  footerText: {
    fontSize: 12,
  },
  footerSub: {
    fontSize: 11,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
