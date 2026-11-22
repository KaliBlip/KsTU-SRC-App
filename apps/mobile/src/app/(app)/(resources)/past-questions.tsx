import { StatusBar } from 'expo-status-bar';
import { BookOpen, GraduationCap, Search, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ResourceCard } from '@/components/ResourceCard';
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
  const isDark = theme.scheme === 'dark';
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);

  const canvasBg = isDark ? '#111214' : '#F8F9FA';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const cardBorder = isDark
    ? { borderWidth: 1, borderColor: '#2A2C33' }
    : CARD_SHADOW;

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

  const toggleMyProgram = () => {
    const next = !myProgramOnly;
    setMyProgramOnly(next);
    if (
      next &&
      user?.current_level &&
      LEVELS.includes(user.current_level as (typeof LEVELS)[number])
    ) {
      setSelectedLevel(user.current_level);
    } else if (!next) {
      setSelectedLevel('All');
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: canvasBg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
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
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.header}>
              <Text style={[styles.eyebrow, { color: theme.mutedText }]}>
                Examination Revision Bank
              </Text>
              <Text style={[styles.title, { color: theme.foreground }]}>
                Past Questions
              </Text>
            </View>

            <View style={[styles.searchBox, { backgroundColor: cardBg }, cardBorder]}>
              <Search size={18} color={theme.mutedText} strokeWidth={1.9} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search course code (e.g. CSM 251) or title..."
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

            {/* Filter Row 1: My Programme + Semester Segmented Control */}
            <View style={styles.filterTopRow}>
              {user?.program_id ? (
                <Pressable
                  onPress={toggleMyProgram}
                  style={[
                    styles.programChip,
                    {
                      backgroundColor: myProgramOnly ? '#1E45FB' : cardBg,
                    },
                    !myProgramOnly && cardBorder,
                  ]}>
                  <GraduationCap
                    size={14}
                    color={myProgramOnly ? '#FFFFFF' : theme.primaryText}
                    strokeWidth={2}
                  />
                  <Text
                    style={[
                      styles.chipLabel,
                      { color: myProgramOnly ? '#FFFFFF' : theme.secondary },
                    ]}>
                    My Programme
                  </Text>
                </Pressable>
              ) : null}

              <View
                style={[
                  styles.semSegmented,
                  { backgroundColor: cardBg },
                  cardBorder,
                ]}>
                {SEMESTERS.map((sem) => {
                  const active = selectedSem === sem.value;
                  return (
                    <Pressable
                      key={sem.label}
                      onPress={() => setSelectedSem(sem.value)}
                      style={[
                        styles.semBtn,
                        active && {
                          backgroundColor: isDark ? '#FFFFFF' : '#141416',
                        },
                      ]}>
                      <Text
                        style={[
                          styles.semLabel,
                          {
                            color: active
                              ? isDark
                                ? '#111111'
                                : '#FFFFFF'
                              : theme.secondary,
                          },
                        ]}>
                        {sem.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Filter Row 2: All Levels visibly spanning full width */}
            <View style={styles.levelsRow}>
              {LEVELS.map((lvl) => {
                const active = selectedLevel === lvl;
                return (
                  <Pressable
                    key={lvl}
                    onPress={() => setSelectedLevel(lvl)}
                    style={[
                      styles.levelChip,
                      {
                        backgroundColor: active
                          ? isDark
                            ? '#FFFFFF'
                            : '#141416'
                          : cardBg,
                      },
                      !active && cardBorder,
                    ]}>
                    <Text
                      style={[
                        styles.chipLabel,
                        {
                          color: active
                            ? isDark
                              ? '#111111'
                              : '#FFFFFF'
                            : theme.secondary,
                        },
                      ]}>
                      {lvl === 'All' ? 'All' : `L${lvl}`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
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
            <View style={[styles.emptyCard, { backgroundColor: cardBg }, cardBorder]}>
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                <BookOpen size={20} color={theme.mutedText} strokeWidth={1.8} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.foreground }]}>
                No past questions found
              </Text>
              <Text style={[styles.emptyBody, { color: theme.secondary }]}>
                Try clearing a level or semester filter, or check back as more
                exam papers are uploaded.
              </Text>
            </View>
          )
        }
      />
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
  content: { paddingHorizontal: roofiSpacing[5] },
  headerBlock: { gap: 14, marginBottom: 16 },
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
  filterTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  programChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: roofiRadii.pill,
  },
  semSegmented: {
    flex: 1,
    flexDirection: 'row',
    padding: 3,
    height: 38,
    borderRadius: roofiRadii.pill,
    gap: 2,
  },
  semBtn: {
    flex: 1,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  semLabel: {
    fontSize: 11,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  levelsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  levelChip: {
    flex: 1,
    height: 36,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipLabel: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  separator: { height: 12 },
  centered: { paddingVertical: 48, alignItems: 'center' },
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
});
