import { router } from 'expo-router';
import {
  Flame,
  GraduationCap,
  HeartHandshake,
  MapPin,
  Megaphone,
} from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import {
  BottomTabInset,
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { firstName, formatIndexNumber } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const QUICK_ACTIONS = [
  {
    label: 'Notice Board',
    subtitle: 'Official memos',
    href: '/(app)/(hub)/notices',
    icon: Megaphone,
    tone: 'personal' as const,
  },
  {
    label: 'Trending',
    subtitle: 'Campus news',
    href: '/(app)/(hub)/trending',
    icon: Flame,
    tone: 'gold' as const,
  },
  {
    label: 'Campus Map',
    subtitle: 'Main & Adako',
    href: '/(app)/(hub)/map',
    icon: MapPin,
    tone: 'sage' as const,
  },
  {
    label: 'Scholarships',
    subtitle: 'Apply & track',
    href: '/(app)/(scholarships)',
    icon: GraduationCap,
    tone: 'personal' as const,
  },
  {
    label: 'Claims',
    subtitle: 'Insurance support',
    href: '/(app)/(claims)',
    icon: HeartHandshake,
    tone: 'company' as const,
  },
];

export default function HubHomeScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top']}>
      <TopHeader
        title={`Hi, ${firstName(user?.name) || 'Student'}`}
        subtitle="KsTU SRC · Campus Hub"
        rightSlot={
          <View
            style={[
              styles.levelPill,
              { backgroundColor: brandPalette.golden },
            ]}>
            <Text
              style={[
                styles.levelPillText,
                {
                  color: brandPalette.chineseBlack,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              {user?.current_level ? `L${user.current_level}` : 'SRC'}
            </Text>
          </View>
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: BottomTabInset + 24 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Hero Student Banner */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: brandPalette.chineseBlack },
          ]}>
          <Text
            style={[
              styles.heroLabel,
              { fontFamily: roofiTypography.fontFamily.bodyBold },
            ]}>
            STUDENT PORTAL PASS
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.heroName,
              { fontFamily: roofiTypography.fontFamily.display },
            ]}>
            {user?.name?.trim() || 'KsTU Student'}
          </Text>
          <Text
            style={[
              styles.heroProgram,
              { fontFamily: roofiTypography.fontFamily.body },
            ]}>
            {user?.program_name || 'Kumasi Technical University'}
          </Text>
          <View style={styles.heroFooter}>
            <Text
              style={[
                styles.heroIndex,
                { fontFamily: roofiTypography.fontFamily.mono },
              ]}>
              {formatIndexNumber(user?.index_no) || user?.email || '—'}
            </Text>
            <View
              style={[
                styles.activeChip,
                { backgroundColor: brandPalette.ultramarineBlue },
              ]}>
              <Text
                style={[
                  styles.activeChipText,
                  { fontFamily: roofiTypography.fontFamily.bodyBold },
                ]}>
                ACTIVE
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Navigation Grid */}
        <View style={styles.sectionHeader}>
          <Text
            style={[
              styles.sectionTitle,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            Explore Features
          </Text>
          <Text
            style={[
              styles.sectionHint,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            Switch groups via menu or tap below
          </Text>
        </View>

        <View style={styles.grid}>
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            const palette = theme[action.tone];
            return (
              <Pressable
                key={action.href}
                onPress={() => router.push(action.href as never)}
                style={({ pressed }) => [
                  styles.gridItem,
                  pressed && styles.pressed,
                ]}>
                <SurfaceCard style={styles.actionCard}>
                  <View
                    style={[
                      styles.iconWrap,
                      {
                        backgroundColor: palette.surface,
                        borderColor: palette.edge,
                      },
                    ]}>
                    <Icon size={20} color={palette.ink} strokeWidth={1.8} />
                  </View>
                  <Text
                    style={[
                      styles.actionTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    {action.label}
                  </Text>
                  <Text
                    style={[
                      styles.actionSub,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {action.subtitle}
                  </Text>
                </SurfaceCard>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[2],
    gap: roofiSpacing[5],
  },
  levelPill: {
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
  },
  levelPillText: {
    fontSize: 12,
    letterSpacing: 0.4,
  },
  heroCard: {
    borderRadius: roofiRadii['2xl'],
    padding: roofiSpacing[5],
    gap: roofiSpacing[1],
  },
  heroLabel: {
    color: brandPalette.golden,
    fontSize: 11,
    letterSpacing: 1,
  },
  heroName: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 30,
    marginTop: 2,
  },
  heroProgram: {
    color: '#B4B6BE',
    fontSize: 13,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: roofiSpacing[4],
  },
  heroIndex: {
    color: '#EFEFEF',
    fontSize: 13,
  },
  activeChip: {
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  activeChipText: {
    color: '#FFFFFF',
    fontSize: 11,
    letterSpacing: 0.6,
  },
  sectionHeader: {
    gap: 2,
  },
  sectionTitle: {
    fontSize: 20,
  },
  sectionHint: {
    fontSize: 13,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: roofiSpacing[3],
  },
  gridItem: {
    width: '48%',
  },
  actionCard: {
    padding: roofiSpacing[4],
    gap: roofiSpacing[2],
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: roofiRadii.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: roofiSpacing[1],
  },
  actionTitle: {
    fontSize: 15,
  },
  actionSub: {
    fontSize: 12,
  },
  pressed: {
    opacity: 0.78,
  },
});
