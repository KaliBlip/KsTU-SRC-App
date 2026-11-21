import { router } from 'expo-router';
import {
  BookOpen,
  CalendarClock,
  FolderDown,
  Scale,
  Search,
  Sparkles,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TOP_HEADER_HEIGHT, TopHeader } from '@/components/ui/TopHeader';
import {
  BottomTabInset,
  roofiRadii,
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
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');

  const resourcesQuery = useCampusResources({ search: search.trim() || undefined });
  const offline = useOfflineResources();
  const incrementDownload = useIncrementResourceDownload();

  const { refreshing, onRefresh } = useManualRefresh(() =>
    Promise.all([resourcesQuery.refetch(), offline.refetch()]),
  );

  const allItems = useMemo(() => resourcesQuery.data ?? [], [resourcesQuery.data]);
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
      pastQuestions: allItems.filter((r) => r.category === 'past_questions').length,
      legal: allItems.filter((r) => r.category === 'legal').length,
      timetables: allItems.filter(
        (r) => r.category === 'timetables' || r.category === 'other',
      ).length,
      saved: offline.items.length,
    }),
    [allItems, offline.items.length],
  );

  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;

  const quickCards = [
    {
      label: 'Past Questions',
      count: counts.pastQuestions,
      subtitle: 'Exam papers by course',
      href: '/(app)/(resources)/past-questions',
      icon: BookOpen,
      surface: theme.personal.surface,
      accent: theme.primary,
    },
    {
      label: 'Legal Docs',
      count: counts.legal,
      subtitle: 'Constitution & policies',
      href: '/(app)/(resources)/legal',
      icon: Scale,
      surface: theme.company.surface,
      accent: theme.company.ink,
    },
    {
      label: 'Timetables & Guides',
      count: counts.timetables,
      subtitle: 'Calendars & handbooks',
      href: '/(app)/(resources)/library',
      icon: CalendarClock,
      surface: theme.sage.surface,
      accent: theme.sage.ink,
    },
    {
      label: 'Saved Offline',
      count: counts.saved,
      subtitle: 'Available without data',
      href: '/(app)/(resources)/library',
      icon: FolderDown,
      surface: theme.surfaceSubtle,
      accent: theme.foreground,
    },
  ];

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        title="Campus Resources"
        subtitle="KsTU SRC · Study & Legal Hub"
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topInset, paddingBottom: BottomTabInset + insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            progressViewOffset={topInset}
            tintColor={theme.primary}
          />
        }>
        {/* Search Input */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <Search size={18} color={theme.mutedText} strokeWidth={1.9} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search past questions, constitution, course code..."
            placeholderTextColor={theme.mutedText}
            style={[
              styles.searchInput,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}
            returnKeyType="search"
          />
        </View>

        {/* 2x2 Category Quick Grid */}
        {!search.trim() ? (
          <View style={styles.grid}>
            {quickCards.map((card) => {
              const Icon = card.icon;
              return (
                <Pressable
                  key={card.label}
                  onPress={() => router.push(card.href as never)}
                  style={({ pressed }) => [styles.gridCell, pressed && styles.pressed]}>
                  <SurfaceCard style={styles.quickCard}>
                    <View style={styles.quickHeader}>
                      <View
                        style={[styles.quickIcon, { backgroundColor: card.surface }]}>
                        <Icon size={18} color={card.accent} strokeWidth={2} />
                      </View>
                      <Text
                        style={[
                          styles.quickCount,
                          {
                            color: theme.foreground,
                            fontFamily: roofiTypography.fontFamily.display,
                          },
                        ]}>
                        {card.count}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.quickTitle,
                        {
                          color: theme.foreground,
                          fontFamily: roofiTypography.fontFamily.display,
                        },
                      ]}>
                      {card.label}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.quickSubtitle,
                        {
                          color: theme.mutedText,
                          fontFamily: roofiTypography.fontFamily.body,
                        },
                      ]}>
                      {card.subtitle}
                    </Text>
                  </SurfaceCard>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* Featured Strip */}
        {!search.trim() && featured.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Sparkles size={16} color={theme.primary} strokeWidth={2} />
                <Text
                  style={[
                    styles.sectionTitle,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.display,
                    },
                  ]}>
                  Featured Documents
                </Text>
              </View>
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
          <Text
            style={[
              styles.sectionTitle,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            {search.trim() ? `Results (${allItems.length})` : 'Recently Added'}
          </Text>

          {resourcesQuery.isLoading ? (
            <View style={styles.centered}>
              <ActivityIndicator color={theme.primary} />
            </View>
          ) : allItems.length === 0 ? (
            <SurfaceCard style={styles.emptyCard}>
              <BookOpen size={28} color={theme.mutedText} strokeWidth={1.6} />
              <Text
                style={[
                  styles.emptyTitle,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                {search.trim() ? 'No matching documents' : 'No resources uploaded yet'}
              </Text>
              <Text
                style={[
                  styles.emptyBody,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                {search.trim()
                  ? 'Try another course code, keyword, or category.'
                  : 'SRC executives will publish past questions, legal docs, and timetables here.'}
              </Text>
            </SurfaceCard>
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

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    paddingHorizontal: roofiSpacing[4],
    gap: roofiSpacing[5],
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
    paddingHorizontal: roofiSpacing[3],
    height: 46,
    borderRadius: roofiRadii.xl,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: roofiSpacing[3],
  },
  gridCell: {
    width: '48%',
  },
  quickCard: {
    padding: roofiSpacing[3],
    gap: 6,
  },
  quickHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  quickIcon: {
    width: 36,
    height: 36,
    borderRadius: roofiRadii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickCount: {
    fontSize: 20,
  },
  quickTitle: {
    fontSize: 14,
  },
  quickSubtitle: {
    fontSize: 11,
  },
  section: {
    gap: roofiSpacing[3],
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 17,
  },
  featuredList: {
    gap: roofiSpacing[3],
    paddingRight: roofiSpacing[4],
  },
  listStack: {
    gap: roofiSpacing[3],
  },
  centered: {
    paddingVertical: roofiSpacing[8],
    alignItems: 'center',
  },
  emptyCard: {
    padding: roofiSpacing[6],
    alignItems: 'center',
    gap: roofiSpacing[2],
  },
  emptyTitle: {
    fontSize: 15,
    marginTop: 4,
  },
  emptyBody: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.78,
  },
});
