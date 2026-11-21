import { BookOpen, GraduationCap, Search } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const LEVELS = ['All', '100', '200', '300', '400'] as const;
const SEMESTERS = [
  { label: 'All Sems', value: null },
  { label: 'Sem 1', value: 1 },
  { label: 'Sem 2', value: 2 },
] as const;

export default function PastQuestionsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);

  const [myProgramOnly, setMyProgramOnly] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState<string>('All');
  const [selectedSem, setSelectedSem] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  const queryParams = useMemo(
    () => ({
      category: 'past_questions' as const,
      programId: myProgramOnly && user?.program_id ? user.program_id : null,
      level: selectedLevel === 'All' ? null : selectedLevel,
      semester: selectedSem,
      search: search.trim() || undefined,
    }),
    [myProgramOnly, user?.program_id, selectedLevel, selectedSem, search],
  );

  const resourcesQuery = useCampusResources(queryParams);
  const offline = useOfflineResources();
  const incrementDownload = useIncrementResourceDownload();

  const { refreshing, onRefresh } = useManualRefresh(() =>
    Promise.all([resourcesQuery.refetch(), offline.refetch()]),
  );

  const items = resourcesQuery.data ?? [];
  const offlineMap = useMemo(
    () => new Map(offline.items.map((item) => [item.id, item])),
    [offline.items],
  );

  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;

  const toggleMyProgram = () => {
    const next = !myProgramOnly;
    setMyProgramOnly(next);
    if (next && user?.current_level && LEVELS.includes(user.current_level as (typeof LEVELS)[number])) {
      setSelectedLevel(user.current_level);
    } else if (!next) {
      setSelectedLevel('All');
    }
  };

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        title="Past Questions"
        subtitle="Examination Papers & Revision Bank"
      />

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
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
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {/* Search */}
            <View
              style={[
                styles.searchBox,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Search size={18} color={theme.mutedText} strokeWidth={1.9} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search course code (e.g. CSM 251) or title..."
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

            {/* Filter Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}>
              {user?.program_id ? (
                <Pressable
                  onPress={toggleMyProgram}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: myProgramOnly ? theme.primary : theme.surface,
                      borderColor: myProgramOnly ? theme.primary : theme.border,
                    },
                  ]}>
                  <GraduationCap
                    size={14}
                    color={myProgramOnly ? '#FFFFFF' : theme.primary}
                    strokeWidth={2}
                  />
                  <Text
                    style={[
                      styles.chipLabel,
                      {
                        color: myProgramOnly ? '#FFFFFF' : theme.foreground,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    My Programme
                  </Text>
                </Pressable>
              ) : null}

              {LEVELS.map((lvl) => {
                const active = selectedLevel === lvl;
                return (
                  <Pressable
                    key={lvl}
                    onPress={() => setSelectedLevel(lvl)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.primary : theme.surface,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.chipLabel,
                        {
                          color: active ? '#FFFFFF' : theme.foreground,
                          fontFamily: active
                            ? roofiTypography.fontFamily.bodyBold
                            : roofiTypography.fontFamily.body,
                        },
                      ]}>
                      {lvl === 'All' ? 'All Levels' : `L${lvl}`}
                    </Text>
                  </Pressable>
                );
              })}

              {SEMESTERS.map((sem) => {
                const active = selectedSem === sem.value;
                return (
                  <Pressable
                    key={sem.label}
                    onPress={() => setSelectedSem(sem.value)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.primary : theme.surface,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.chipLabel,
                        {
                          color: active ? '#FFFFFF' : theme.foreground,
                          fontFamily: active
                            ? roofiTypography.fontFamily.bodyBold
                            : roofiTypography.fontFamily.body,
                        },
                      ]}>
                      {sem.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <ResourceCard
            resource={item}
            offlineEntry={offlineMap.get(item.id)}
            isSaving={offline.savingId === item.id}
            onSaveOffline={offline.saveResource}
            onRemoveOffline={offline.removeResource}
            onOpened={(id) => incrementDownload.mutate(id)}
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          resourcesQuery.isLoading ? (
            <View style={styles.centered}>
              <ActivityIndicator color={theme.primary} />
            </View>
          ) : (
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
                No past questions found
              </Text>
              <Text
                style={[
                  styles.emptyBody,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Try clearing a level or semester filter, or check back as more exam papers are
                uploaded.
              </Text>
            </SurfaceCard>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    paddingHorizontal: roofiSpacing[4],
  },
  headerBlock: {
    gap: roofiSpacing[3],
    marginBottom: roofiSpacing[4],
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
  chipsRow: {
    gap: 8,
    paddingRight: roofiSpacing[4],
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
  },
  separator: {
    height: roofiSpacing[3],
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
});
