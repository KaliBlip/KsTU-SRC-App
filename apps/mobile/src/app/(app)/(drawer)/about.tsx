import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  ArrowUpRight,
  Building2,
  ChevronRight,
  FileText,
  Globe,
  GraduationCap,
  Mail,
  MapPin,
  Scale,
  ShieldCheck,
} from '@/components/ui/icons';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SocialLinksGrid } from '@/components/SocialLinksGrid';
import { TopHeader } from '@/components/ui/TopHeader';
import { WEB_BASE_URL } from '@/config/env';
import { brandPalette, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useScrollHeader } from '@/hooks/use-scroll-header';
import { hapticSelection } from '@/lib/haptics';
import { useTheme } from '@/theme/useTheme';

const SRC_AVATAR = require('@/assets/images/src-avatar.jpg');

const OFFICIAL_LINKS = [
  {
    title: 'KsTU Website',
    subtitle: 'kstu.edu.gh',
    url: 'https://kstu.edu.gh',
    icon: Globe,
  },
  {
    title: 'Student Portal',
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
          backgroundColor: theme.surface,
          borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
          borderColor: 'rgba(255,255,255,0.08)',
        },
        !isDark && CARD_SHADOW,
      ]}>
      {children}
    </View>
  );
}

export default function AboutScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { topInset } = useScrollHeader();
  const version = Constants.expoConfig?.version ?? '1.7.0';
  const buildNumber =
    Constants.expoConfig?.ios?.buildNumber ??
    String(Constants.expoConfig?.android?.versionCode ?? '39');

  const isDark = theme.scheme === 'dark';

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader floating title="About KsTU SRC" />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topInset + 10, paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Centered Apple HIG App Identity Hero */}
        <View style={styles.hero}>
          <View
            style={[
              styles.crestWrap,
              {
                backgroundColor: theme.surface,
                borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.06)',
              },
              !isDark && HERO_SHADOW,
            ]}>
            <Image
              source={SRC_AVATAR}
              style={styles.crest}
              contentFit="cover"
            />
          </View>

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

          <Text
            style={[
              styles.versionLine,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.mono,
              },
            ]}>
            v{version} ({buildNumber}) · Students First
          </Text>

          <Text
            style={[
              styles.mission,
              {
                color: theme.secondary,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            Official student companion of Kumasi Technical University SRC for
            notices, group chats, resources, welfare, and campus navigation.
          </Text>
        </View>

        {/* Office & Support */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.mono,
              },
            ]}>
            OFFICE &amp; SUPPORT
          </Text>
          <GroupedCard>
            <View style={styles.row}>
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                <MapPin size={17} color={theme.secondary} strokeWidth={1.9} />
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
                    SRC Secretariat
                  </Text>
                  <Text
                    style={[
                      styles.rowSub,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    Amakom Main Campus · Mon–Fri, 8:30 AM – 4:30 PM
                  </Text>
                </View>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Email Student Support at src@kstu.edu.gh"
              onPress={() => {
                hapticSelection();
                void Linking.openURL('mailto:src@kstu.edu.gh');
              }}
              style={({ pressed }) => [
                styles.row,
                pressed && { backgroundColor: theme.surfaceSubtle },
              ]}>
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: theme.personal.surface },
                ]}>
                <Mail
                  size={17}
                  color={brandPalette.ultramarineBlue}
                  strokeWidth={1.9}
                />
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
                    Student Support
                  </Text>
                  <Text
                    style={[
                      styles.rowSub,
                      {
                        color: theme.mutedText,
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

        {/* Official Portals */}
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
                  accessibilityRole="link"
                  accessibilityLabel={`Open ${link.title}`}
                  onPress={() => {
                    hapticSelection();
                    void WebBrowser.openBrowserAsync(link.url);
                  }}
                  style={({ pressed }) => [
                    styles.row,
                    pressed && { backgroundColor: theme.surfaceSubtle },
                  ]}>
                  <View
                    style={[
                      styles.iconBadge,
                      { backgroundColor: theme.surfaceSubtle },
                    ]}>
                    <Icon size={17} color={theme.secondary} strokeWidth={1.9} />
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

        {/* Governance & Legal */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.mono,
              },
            ]}>
            LEGAL
          </Text>
          <GroupedCard>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Read SRC Constitution and Handbooks"
              onPress={() => {
                hapticSelection();
                router.navigate('/legal');
              }}
              style={({ pressed }) => [
                styles.row,
                pressed && { backgroundColor: theme.surfaceSubtle },
              ]}>
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                <Scale size={17} color={theme.secondary} strokeWidth={1.9} />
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
                </View>
                <ChevronRight size={17} color={theme.mutedText} strokeWidth={1.9} />
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Open Terms of Use"
              onPress={() => {
                hapticSelection();
                void WebBrowser.openBrowserAsync(`${WEB_BASE_URL}/terms`);
              }}
              style={({ pressed }) => [
                styles.row,
                pressed && { backgroundColor: theme.surfaceSubtle },
              ]}>
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                <FileText size={17} color={theme.secondary} strokeWidth={1.9} />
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
                    Terms of Use
                  </Text>
                </View>
                <ArrowUpRight size={17} color={theme.mutedText} strokeWidth={1.9} />
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Open Privacy Policy"
              onPress={() => {
                hapticSelection();
                void WebBrowser.openBrowserAsync(`${WEB_BASE_URL}/privacy`);
              }}
              style={({ pressed }) => [
                styles.row,
                pressed && { backgroundColor: theme.surfaceSubtle },
              ]}>
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                <ShieldCheck size={17} color={theme.secondary} strokeWidth={1.9} />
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
                    Privacy Policy
                  </Text>
                </View>
                <ArrowUpRight size={17} color={theme.mutedText} strokeWidth={1.9} />
              </View>
            </Pressable>
          </GroupedCard>
        </View>

        {/* Official Social Channels */}
        <SocialLinksGrid />

        {/* Quiet Copyright Footer */}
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
      </ScrollView>
    </View>
  );
}

const HERO_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
  },
  android: { elevation: 3 },
  default: {},
});

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
  },
  android: { elevation: 2 },
  default: {},
});

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    paddingHorizontal: roofiSpacing[5],
    gap: 22,
  },
  hero: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
    paddingBottom: 4,
  },
  crestWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: 6,
  },
  crest: {
    width: '100%',
    height: '100%',
  },
  appName: {
    fontSize: 23,
    lineHeight: 28,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  versionLine: {
    fontSize: 12,
    lineHeight: 16,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  mission: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 320,
    marginTop: 4,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: 4,
    fontFamily: roofiTypography.fontFamily.ui,
  },
  groupedCard: {
    borderRadius: 20,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBodyWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    fontSize: 12.5,
    lineHeight: 17,
  },
  footerText: {
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
    paddingBottom: 8,
  },
});
