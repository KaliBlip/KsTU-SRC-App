import Constants from 'expo-constants';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { ExternalLink, Globe, ShieldCheck } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

const SRC_AVATAR = require('@/assets/images/src-avatar.jpg');

export default function AboutScreen() {
  const theme = useTheme();
  const version = Constants.expoConfig?.version ?? '1.2.6';

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top', 'bottom']}>
      <TopHeader title="About KsTU SRC" subtitle="Kumasi Technical University" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <SurfaceCard style={styles.heroCard}>
          <Image
            source={SRC_AVATAR}
            style={[styles.crest, { borderColor: theme.border }]}
            contentFit="cover"
          />
          <Text
            style={[
              styles.appName,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            KsTU SRC Mobile
          </Text>
          <View
            style={[
              styles.versionPill,
              { backgroundColor: brandPalette.golden },
            ]}>
            <Text
              style={[
                styles.versionText,
                {
                  color: brandPalette.chineseBlack,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              VERSION {version}
            </Text>
          </View>
          <Text
            style={[
              styles.mission,
              {
                color: theme.secondary,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            Connecting Kumasi Technical University students with official SRC
            announcements, interactive campus navigation, scholarship
            applications, and student welfare insurance claims.
          </Text>
        </SurfaceCard>

        <SurfaceCard style={styles.linksCard}>
          <Pressable
            onPress={() => void WebBrowser.openBrowserAsync('https://kstu.edu.gh')}
            style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}>
            <View
              style={[
                styles.linkIcon,
                { backgroundColor: theme.personal.surface },
              ]}>
              <Globe size={18} color={theme.primary} strokeWidth={1.8} />
            </View>
            <View style={styles.linkMeta}>
              <Text
                style={[
                  styles.linkTitle,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                KsTU Official Website
              </Text>
              <Text
                style={[
                  styles.linkSub,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                kstu.edu.gh
              </Text>
            </View>
            <ExternalLink size={16} color={theme.mutedText} />
          </Pressable>

          <View style={[styles.divider, { backgroundColor: theme.divider }]} />

          <Pressable
            onPress={() =>
              void WebBrowser.openBrowserAsync('https://student.kstu.edu.gh/login')
            }
            style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}>
            <View
              style={[
                styles.linkIcon,
                { backgroundColor: theme.sage.surface },
              ]}>
              <ShieldCheck size={18} color={theme.sage.ink} strokeWidth={1.8} />
            </View>
            <View style={styles.linkMeta}>
              <Text
                style={[
                  styles.linkTitle,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                KsTU Student Portal
              </Text>
              <Text
                style={[
                  styles.linkSub,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                student.kstu.edu.gh
              </Text>
            </View>
            <ExternalLink size={16} color={theme.mutedText} />
          </Pressable>
        </SurfaceCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    padding: roofiSpacing[5],
    gap: roofiSpacing[4],
  },
  heroCard: {
    alignItems: 'center',
    gap: roofiSpacing[3],
    paddingVertical: roofiSpacing[6],
  },
  crest: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 1,
  },
  appName: { fontSize: 22 },
  versionPill: {
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  versionText: { fontSize: 11, letterSpacing: 0.7 },
  mission: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  linksCard: {
    padding: roofiSpacing[4],
    gap: roofiSpacing[3],
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  linkIcon: {
    width: 40,
    height: 40,
    borderRadius: roofiRadii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkMeta: { flex: 1, gap: 2 },
  linkTitle: { fontSize: 15 },
  linkSub: { fontSize: 12 },
  divider: { height: 1 },
  pressed: { opacity: 0.75 },
});
