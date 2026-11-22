import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  FolderDown,
  Scale,
  Search,
  Sparkles,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ResourceCard } from '@/components/ResourceCard';
import {
  BottomTabInset,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import {
  useCampusResources,
  useIncrementResourceDownload,
  useOfflineResources,
} from '@/hooks/use-resources';
import { useTheme } from '@/theme/useTheme';

export default function ResourcesHomeScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');

  const canvasBg = isDark ? '#111214' : '#F8F9FA';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const cardBorder = isDark
    ? { borderWidth: 1, borderColor: '#2A2C33' }
    : CARD_SHADOW;

  const resourcesQuery = useCampusResources({
    search: search.trim() || undefined,
  });
  const offline = useOfflineResources();
  const incrementDownload = useIncrementResourceDownload();

  const { refreshing, onRefresh } = useManualRefresh(() =>
    Promise.all([resourcesQuery.refetch(), offline.refetch()]),
  );

  const allItems = useMemo(
    () => resourcesQuery.data ?? [],
    [resourcesQuery.data],
  );
  const offlineMap = useMemo(
    () => new Map(offline.items.map((item) => [item.id, item])),
    [offline.items],
  );

  const featured = useMemo(
    () => allItems.filter((item) => item.is_featured).slice(0, 6),
    [allItems],
  );

  const counts = useMemo(
    () => ({
      pastQuestions: allItems.filter((r) => r.category === 'past_questions')
        .length,
      legal: allItems.filter((r) => r.category === 'legal').length,
      timetables: allItems.filter(
        (r) => r.category === 'timetables' || r.category === 'other',
      ).length,
      saved: offline.items.length,
    }),
    [allItems, offline.items.length],
  );

  return (
    <View style={[styles.root, { backgroundColor: canvasBg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 16) + 12,
            paddingBottom: BottomTabInset + insets.bottom + 28,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
          />
        }>
        {/* Editorial Page Header */}
        <View style={styles.header}>
          <Text style={[styles.eyebrow, { color: theme.mutedText }]}>
            KsTU SRC · Study &amp; Legal Hub
          </Text>
          <Text style={[styles.title, { color: theme.foreground }]}>
            Campus Resources
          </Text>
        </View>

        {/* Search */}
        <View style={[styles.searchBox, { backgroundColor: cardBg }, cardBorder]}>
          <Search size={18} color={theme.mutedText} strokeWidth={1.9} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search past questions, constitution, course code..."
            placeholderTextColor={theme.mutedText}
            style={[styles.searchInput, { color: theme.foreground }]}
            returnKeyType="search"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <X size={16} color={theme.mutedText} />
            </Pressable>
          ) : null}
        </View>

        {/* Primary Visual Bento Pair + Compact Metrics */}
        {!search.trim() ? (
          <View style={styles.bentoStack}>
            <View style={styles.heroGrid}>
              <Pressable
                onPress={() =>
                  router.push('/(app)/(resources)/past-questions' as never)
                }
                style={({ pressed }) => [
                  styles.heroTile,
                  styles.heroTileBlue,
                  pressed && styles.pressed,
                ]}>
                <View style={styles.heroTileTop}>
                  <View style={styles.heroIconLight}>
                    <BookOpen size={20} color="#FFFFFF" strokeWidth={2} />
                  </View>
                  <View style={styles.heroArrowWrap}>
                    <ArrowUpRight size={16} color="#FFFFFF" strokeWidth={2.2} />
                  </View>
                </View>

                <View style={styles.heroTileBody}>
                  <Text style={styles.heroBadgeLight}>
                    {counts.pastQuestions}{' '}
                    {counts.pastQuestions === 1 ? 'paper' : 'papers'}
                  </Text>
                  <Text style={styles.heroTileTitle}>Past{'\n'}Questions</Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => router.push('/(app)/(resources)/legal' as never)}
                style={({ pressed }) => [
                  styles.heroTile,
                  { backgroundColor: isDark ? '#252730' : '#141416' },
                  isDark && { borderWidth: 1, borderColor: '#343746' },
                  pressed && styles.pressed,
                ]}>
                <View style={styles.heroTileTop}>
                  <View style={styles.heroIconDark}>
                    <Scale size={20} color="#F8DF45" strokeWidth={2} />
                  </View>
                  <View style={styles.heroArrowWrap}>
                    <ArrowUpRight size={16} color="#FFFFFF" strokeWidth={2.2} />
                  </View>
                </View>

                <View style={styles.heroTileBody}>
                  <Text style={styles.heroBadgeDark}>
                    {counts.legal} {counts.legal === 1 ? 'doc' : 'docs'}
                  </Text>
                  <Text style={styles.heroTileTitle}>Legal{'\n'}Documents</Text>
                </View>
              </Pressable>
            </View>

            <View style={styles.metricsRow}>
              <Pressable
                onPress={() =>
                  router.push('/(app)/(resources)/library' as never)
                }
                style={({ pressed }) => [
                  styles.metricCard,
                  { backgroundColor: cardBg },
                  cardBorder,
                  pressed && styles.pressed,
                ]}>
                <View
                  style={[
                    styles.metricIcon,
                    { backgroundColor: theme.sage.surface },
                  ]}>
                  <CalendarClock size={17} color={theme.sage.ink} strokeWidth={2} />
                </View>
                <View style={styles.metricCopy}>
                  <Text style={[styles.metricValue, { color: theme.foreground }]}>
                    {counts.timetables}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.metricLabel, { color: theme.mutedText }]}>
                    Timetables
                  </Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() =>
                  router.push('/(app)/(resources)/library' as never)
                }
                style={({ pressed }) => [
                  styles.metricCard,
                  { backgroundColor: cardBg },
                  cardBorder,
                  pressed && styles.pressed,
                ]}>
                <View
                  style={[
                    styles.metricIcon,
                    { backgroundColor: theme.personal.surface },
                  ]}>
                  <FolderDown
                    size={17}
                    color={theme.personal.ink}
                    strokeWidth={2}
                  />
                </View>
                <View style={styles.metricCopy}>
                  <Text style={[styles.metricValue, { color: theme.foreground }]}>
                    {counts.saved}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.metricLabel, { color: theme.mutedText }]}>
                    Saved Offline
                  </Text>
                </View>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Featured Strip */}
        {!search.trim() && featured.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Sparkles size={16} color={theme.primary} strokeWidth={2} />
              <Text style={[styles.sectionTitle, { color: theme.foreground }]}>
                Featured documents
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.featuredList}>
              {featured.map((item) => (
                <ResourceCard
                  key={item.id}
                  resource={item}
                  compact
                  offlineEntry={offlineMap.get(item.id)}
                  isSaving={offline.savingId === item.id}
                  onSaveOffline={offline.saveResource}
                  onRemoveOffline={offline.removeResource}
                  onOpened={(id) => incrementDownload.mutate(id)}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Recently Added / Search Results */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.foreground }]}>
            {search.trim() ? `Results (${allItems.length})` : 'Recently added'}
          </Text>

          {resourcesQuery.isLoading ? (
            <View style={[styles.loadingCard, { backgroundColor: cardBg }, cardBorder]}>
              <ActivityIndicator color={theme.primary} />
            </View>
          ) : allItems.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: cardBg }, cardBorder]}>
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                <BookOpen size={20} color={theme.mutedText} strokeWidth={1.8} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.foreground }]}>
                {search.trim()
                  ? 'No matching documents'
                  : 'No resources uploaded yet'}
              </Text>
              <Text style={[styles.emptyBody, { color: theme.secondary }]}>
                {search.trim()
                  ? 'Try another course code, keyword, or category.'
                  : 'SRC executives will publish past questions, legal docs, and timetables here.'}
              </Text>
            </View>
          ) : (
            <View style={styles.listStack}>
              {allItems.slice(0, 15).map((item) => (
                <ResourceCard
                  key={item.id}
                  resource={item}
                  offlineEntry={offlineMap.get(item.id)}
                  isSaving={offline.savingId === item.id}
                  onSaveOffline={offline.saveResource}
                  onRemoveOffline={offline.removeResource}
                  onOpened={(id) => incrementDownload.mutate(id)}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  android: {
    elevation: 2,
  },
  default: {},
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: roofiSpacing[5],
    gap: roofiSpacing[5],
  },
  header: { gap: 4 },
  eyebrow: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  title: {
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
    fontFamily: roofiTypography.fontFamily.display,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 0,
  },
  bentoStack: { gap: 12 },
  heroGrid: { flexDirection: 'row', gap: 12 },
  heroTile: {
    flex: 1,
    minHeight: 162,
    borderRadius: 24,
    padding: 18,
    justifyContent: 'space-between',
    ...CARD_SHADOW,
  },
  heroTileBlue: { backgroundColor: '#1E45FB' },
  heroTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroIconLight: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIconDark: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroArrowWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTileBody: { gap: 4 },
  heroBadgeLight: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.78)',
    fontFamily: roofiTypography.fontFamily.body,
  },
  heroBadgeDark: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.68)',
    fontFamily: roofiTypography.fontFamily.body,
  },
  heroTileTitle: {
    fontSize: 19,
    lineHeight: 23,
    letterSpacing: -0.3,
    color: '#FFFFFF',
    fontFamily: roofiTypography.fontFamily.display,
  },
  metricsRow: { flexDirection: 'row', gap: 12 },
  metricCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    padding: 15,
  },
  metricIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricCopy: { flex: 1 },
  metricValue: {
    fontSize: 20,
    lineHeight: 24,
    fontFamily: roofiTypography.fontFamily.display,
  },
  metricLabel: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.body,
  },
  section: { gap: 12 },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: roofiTypography.fontFamily.display,
  },
  featuredList: {
    gap: 12,
    paddingRight: roofiSpacing[4],
  },
  listStack: { gap: 12 },
  loadingCard: {
    borderRadius: 22,
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyCard: {
    borderRadius: 22,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyBody: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
  pressed: { opacity: 0.85 },
});
