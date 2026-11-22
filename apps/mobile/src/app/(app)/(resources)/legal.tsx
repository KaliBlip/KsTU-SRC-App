import { StatusBar } from 'expo-status-bar';
import { Scale, Search, X } from 'lucide-react-native';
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

export default function LegalDocumentsScreen() {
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
    category: 'legal',
    search: search.trim() || undefined,
  });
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
                SRC Constitution, Handbooks &amp; Policies
              </Text>
              <Text style={[styles.title, { color: theme.foreground }]}>
                Legal Documents
              </Text>
            </View>

            <View style={[styles.searchBox, { backgroundColor: cardBg }, cardBorder]}>
              <Search size={18} color={theme.mutedText} strokeWidth={1.9} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search constitution, student handbook, policy..."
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
                <Scale size={20} color={theme.mutedText} strokeWidth={1.8} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.foreground }]}>
                No legal documents yet
              </Text>
              <Text style={[styles.emptyBody, { color: theme.secondary }]}>
                Official SRC constitutions, judicial board rulings, and student
                handbooks will appear here.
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
