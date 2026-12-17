import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  Building2,
  ChevronRight,
  Clock,
  FileText,
  Globe,
  GraduationCap,
  HeartHandshake,
  Mail,
  MapPin,
  Scale,
  ShieldCheck,
} from 'lucide-react-native';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SocialLinksGrid } from '@/components/SocialLinksGrid';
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
  },
  {
    title: 'KsTU Student Portal',
    subtitle: 'student.kstu.edu.gh',
    url: 'https://student.kstu.edu.gh/login',
    icon: ShieldCheck,
  },
  {
    title: 'Virtual Classroom (V-Class)',
    subtitle: 'vclass.kstu.edu.gh',
    url: 'https://vclass.kstu.edu.gh',
    icon: GraduationCap,
  },
  {
    title: 'SRC Web Portal',
    subtitle: 'src-kstu.com',
    url: 'https://src-kstu.com',
    icon: Building2,
  },
] as const;

function GroupedCard({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  return (
    <View
      style={[
        styles.groupedCard,
        {
          backgroundColor: isDark ? '#1C1D21' : '#FFFFFF',
          borderColor: isDark ? '#2A2C33' : theme.divider,
        },
        !isDark && CARD_SHADOW,
        isDark && { borderWidth: StyleSheet.hairlineWidth },
      ]}>
      {children}
    </View>
  );
}

export default function AboutScreen() {
  const theme = useTheme();
  const router = useRouter();
  const version = Constants.expoConfig?.version ?? '1.3.0';
  const buildNumber =
    Constants.expoConfig?.ios?.buildNumber ??
    String(Constants.expoConfig?.android?.versionCode ?? '1');

  const isDark = theme.scheme === 'dark';
  const canvasBg = isDark ? '#111214' : '#F8F9FA';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const chipBg = isDark ? '#27292E' : '#EFEFEF';

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: canvasBg }]}
      edges={['top', 'bottom']}>
      <TopHeader title="About KsTU SRC" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {/* Calm Editorial Identity Header */}
        <View
          style={[
            styles.identityCard,
            { backgroundColor: cardBg },
            !isDark && CARD_SHADOW,
            isDark && { borderWidth: StyleSheet.hairlineWidth, borderColor: '#2A2C33' },
          ]}>
          <View style={styles.identityTop}>
            <Image
              source={SRC_AVATAR}
              style={[styles.crest, { borderColor: theme.divider }]}
              contentFit="cover"
            />
            <View style={styles.identityMeta}>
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
                <View style={[styles.versionChip, { backgroundColor: chipBg }]}>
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
        </View>

        {/* What You Can Do */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.mono,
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
                    { backgroundColor: cardBg },
                    !isDark && CARD_SHADOW,
                    isDark && { borderWidth: StyleSheet.hairlineWidth, borderColor: '#2A2C33' },
                  ]}>
                  <Icon size={20} color={theme.primary} strokeWidth={1.85} />
                  <Text
                    style={[
                      styles.capTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.ui,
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
                fontFamily: roofiTypography.fontFamily.mono,
              },
            ]}>
            SRC SECRETARIAT &amp; SUPPORT
          </Text>
          <GroupedCard>
            <View style={styles.infoRow}>
              <View style={styles.iconSlot}>
                <MapPin size={19} color={theme.secondary} strokeWidth={1.85} />
              </View>
              <View
                style={[
                  styles.rowBodyWrap,
                  {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.divider,
                  },
                ]}>
                <View style={styles.rowBody}>
                  <Text
                    style={[
                      styles.rowTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.ui,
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
            </View>

            <View style={styles.infoRow}>
              <View style={styles.iconSlot}>
                <Clock size={19} color={theme.secondary} strokeWidth={1.85} />
              </View>
              <View
                style={[
                  styles.rowBodyWrap,
                  {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.divider,
                  },
                ]}>
                <View style={styles.rowBody}>
                  <Text
                    style={[
                      styles.rowTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.ui,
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
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Email Student Support at src@kstu.edu.gh"
              onPress={() => void Linking.openURL('mailto:src@kstu.edu.gh')}
              style={({ pressed }) => [
                styles.infoRow,
                pressed && styles.pressed,
              ]}>
              <View style={styles.iconSlot}>
                <Mail size={19} color={theme.primary} strokeWidth={1.85} />
              </View>
              <View style={styles.rowBodyWrap}>
                <View style={styles.rowBody}>
                  <Text
                    style={[
                      styles.rowTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.ui,
                      },
                    ]}>
                    Student Support Email
                  </Text>
                  <Text
                    style={[
                      styles.rowSub,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.mono,
                      },
                    ]}>
                    src@kstu.edu.gh
                  </Text>
                </View>
                <ArrowUpRight size={17} color={theme.mutedText} strokeWidth={1.9} />
              </View>
            </Pressable>
          </GroupedCard>
        </View>

        {/* Official University & SRC Links */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.mono,
              },
            ]}>
            OFFICIAL PORTALS
          </Text>
          <GroupedCard>
            {OFFICIAL_LINKS.map((link, idx) => {
              const Icon = link.icon;
              const isLast = idx === OFFICIAL_LINKS.length - 1;
              return (
                <Pressable
                  key={link.url}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${link.title}`}
                  onPress={() => void WebBrowser.openBrowserAsync(link.url)}
                  style={({ pressed }) => [
                    styles.infoRow,
                    pressed && styles.pressed,
                  ]}>
                  <View style={styles.iconSlot}>
                    <Icon size={19} color={theme.secondary} strokeWidth={1.85} />
                  </View>
                  <View
                    style={[
                      styles.rowBodyWrap,
                      !isLast && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.divider,
                      },
                    ]}>
                    <View style={styles.rowBody}>
                      <Text
                        style={[
                          styles.rowTitle,
                          {
                            color: theme.foreground,
                            fontFamily: roofiTypography.fontFamily.ui,
                          },
                        ]}>
                        {link.title}
                      </Text>
                      <Text
                        style={[
                          styles.rowSub,
                          {
                            color: theme.mutedText,
                            fontFamily: roofiTypography.fontFamily.mono,
                          },
                        ]}>
                        {link.subtitle}
                      </Text>
                    </View>
                    <ArrowUpRight size={17} color={theme.mutedText} strokeWidth={1.9} />
                  </View>
                </Pressable>
              );
            })}
          </GroupedCard>
        </View>

        {/* Governance & Legal Quick Access */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.mono,
              },
            ]}>
            GOVERNANCE &amp; PRIVACY
          </Text>
          <GroupedCard>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Read SRC Constitution and Handbooks"
              onPress={() => router.push('/(app)/(resources)/legal')}
              style={({ pressed }) => [
                styles.infoRow,
                pressed && styles.pressed,
              ]}>
              <View style={styles.iconSlot}>
                <Scale size={19} color={theme.secondary} strokeWidth={1.85} />
              </View>
              <View
                style={[
                  styles.rowBodyWrap,
                  {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.divider,
                  },
                ]}>
                <View style={styles.rowBody}>
                  <Text
                    style={[
                      styles.rowTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.ui,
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
                <ChevronRight size={17} color={theme.mutedText} strokeWidth={1.9} />
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open Privacy Policy and Data Protection"
              onPress={() =>
                void WebBrowser.openBrowserAsync('https://src-kstu.com/privacy')
              }
              style={({ pressed }) => [
                styles.infoRow,
                pressed && styles.pressed,
              ]}>
              <View style={styles.iconSlot}>
                <FileText size={19} color={theme.secondary} strokeWidth={1.85} />
              </View>
              <View style={styles.rowBodyWrap}>
                <View style={styles.rowBody}>
                  <Text
                    style={[
                      styles.rowTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.ui,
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
                <ArrowUpRight size={17} color={theme.mutedText} strokeWidth={1.9} />
              </View>
            </Pressable>
          </GroupedCard>
        </View>

        {/* Official Social Channels */}
        <View style={styles.socialCard}>
          <SocialLinksGrid />
        </View>

        {/* Quiet Footer */}
        <View style={styles.footer}>
          <Text
            style={[
              styles.footerText,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.ui,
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

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  android: {
    elevation: 1,
  },
  default: {},
});

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[4],
    paddingBottom: roofiSpacing[10],
    gap: roofiSpacing[5],
  },
  identityCard: {
    borderRadius: 24,
    borderCurve: 'continuous',
    padding: 20,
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
    borderWidth: StyleSheet.hairlineWidth,
  },
  identityMeta: {
    flex: 1,
    gap: 4,
  },
  appName: {
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.2,
  },
  metaPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
    marginTop: 2,
  },
  versionChip: {
    paddingHorizontal: roofiSpacing[2],
    paddingVertical: 3,
    borderRadius: roofiRadii.md,
  },
  versionChipText: {
    fontSize: 11,
    lineHeight: 15,
    fontVariant: ['tabular-nums'],
  },
  motto: {
    fontSize: 13,
    lineHeight: 18,
  },
  mission: {
    fontSize: 15,
    lineHeight: 22,
  },
  sectionBlock: {
    gap: roofiSpacing[2],
  },
  sectionLabel: {
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.7,
    paddingHorizontal: 4,
  },
  capGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: roofiSpacing[3],
  },
  capCard: {
    width: '48%',
    flexGrow: 1,
    borderRadius: 20,
    borderCurve: 'continuous',
    padding: roofiSpacing[4],
    gap: 8,
  },
  capTitle: {
    fontSize: 15,
    lineHeight: 20,
    marginTop: 2,
  },
  capCaption: {
    fontSize: 13,
    lineHeight: 18,
  },
  groupedCard: {
    borderRadius: 20,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  infoRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
  },
  iconSlot: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBodyWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
    paddingVertical: 13,
    paddingRight: 16,
    marginLeft: 12,
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    lineHeight: 20,
  },
  rowSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  socialCard: {
    paddingTop: roofiSpacing[1],
  },
  footer: {
    alignItems: 'center',
    gap: 4,
    paddingTop: roofiSpacing[1],
    paddingBottom: roofiSpacing[4],
  },
  footerText: {
    fontSize: 12,
    lineHeight: 16,
  },
  footerSub: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
