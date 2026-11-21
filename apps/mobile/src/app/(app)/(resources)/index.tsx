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

export default function ResourcesHomeScreen() {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');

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
    <View style={styles.root}>
      <StatusBar style="dark" />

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
            tintColor="#1E45FB"
          />
        }>
        {/* Editorial Page Header */}
        <View style={styles.header}>
          <Text style={styles.eyebrow}>KsTU SRC · Study &amp; Legal Hub</Text>
          <Text style={styles.title}>Campus Resources</Text>
        </View>

        {/* Clean Borderless Shadowed Search */}
        <View style={styles.searchBox}>
          <Search size={18} color="#94A3B8" strokeWidth={1.9} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search past questions, constitution, course code..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
            returnKeyType="search"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <X size={16} color="#94A3B8" />
            </Pressable>
          ) : null}
        </View>

        {/* Primary Visual Bento Pair + Compact Metrics */}
        {!search.trim() ? (
          <View style={styles.bentoStack}>
            <View style={styles.heroGrid}>
              {/* Past Questions Hero Tile */}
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

              {/* Legal Docs Hero Tile */}
              <Pressable
                onPress={() => router.push('/(app)/(resources)/legal' as never)}
                style={({ pressed }) => [
                  styles.heroTile,
                  styles.heroTileDark,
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

            {/* Secondary Compact Metric Row */}
            <View style={styles.metricsRow}>
              <Pressable
                onPress={() =>
                  router.push('/(app)/(resources)/library' as never)
                }
                style={({ pressed }) => [
                  styles.metricCard,
                  pressed && styles.pressed,
                ]}>
                <View
                  style={[styles.metricIcon, { backgroundColor: '#ECFDF5' }]}>
                  <CalendarClock size={17} color="#059669" strokeWidth={2} />
                </View>
                <View style={styles.metricCopy}>
                  <Text style={styles.metricValue}>{counts.timetables}</Text>
                  <Text numberOfLines={1} style={styles.metricLabel}>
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
                  pressed && styles.pressed,
                ]}>
                <View
                  style={[styles.metricIcon, { backgroundColor: '#EEF2FF' }]}>
                  <FolderDown size={17} color="#1E45FB" strokeWidth={2} />
                </View>
                <View style={styles.metricCopy}>
                  <Text style={styles.metricValue}>{counts.saved}</Text>
                  <Text numberOfLines={1} style={styles.metricLabel}>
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
              <Sparkles size={16} color="#1E45FB" strokeWidth={2} />
              <Text style={styles.sectionTitle}>Featured documents</Text>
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
          <Text style={styles.sectionTitle}>
            {search.trim() ? `Results (${allItems.length})` : 'Recently added'}
          </Text>

          {resourcesQuery.isLoading ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator color="#1E45FB" />
            </View>
          ) : allItems.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <BookOpen size={20} color="#64748B" strokeWidth={1.8} />
              </View>
              <Text style={styles.emptyTitle}>
                {search.trim()
                  ? 'No matching documents'
                  : 'No resources uploaded yet'}
              </Text>
              <Text style={styles.emptyBody}>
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
  root: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  content: {
    paddingHorizontal: roofiSpacing[5],
    gap: roofiSpacing[5],
  },
  header: {
    gap: 4,
  },
  eyebrow: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  title: {
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    ...CARD_SHADOW,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 0,
  },
  bentoStack: {
    gap: 12,
  },
  heroGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  heroTile: {
    flex: 1,
    minHeight: 162,
    borderRadius: 24,
    padding: 18,
    justifyContent: 'space-between',
    ...CARD_SHADOW,
  },
  heroTileBlue: {
    backgroundColor: '#1E45FB',
  },
  heroTileDark: {
    backgroundColor: '#141416',
  },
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
  heroTileBody: {
    gap: 4,
  },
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
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 15,
    ...CARD_SHADOW,
  },
  metricIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricCopy: {
    flex: 1,
  },
  metricValue: {
    fontSize: 20,
    lineHeight: 24,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  metricLabel: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: roofiTypography.fontFamily.body,
  },
  section: {
    gap: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 17,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  featuredList: {
    gap: 12,
    paddingRight: roofiSpacing[4],
  },
  listStack: {
    gap: 12,
  },
  loadingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 32,
    alignItems: 'center',
    ...CARD_SHADOW,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
    ...CARD_SHADOW,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  emptyTitle: {
    fontSize: 15,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyBody: {
    fontSize: 13,
    lineHeight: 19,
    color: '#64748B',
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
  pressed: {
    opacity: 0.85,
  },
});
