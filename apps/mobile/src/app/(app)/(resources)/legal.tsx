import { Scale, Search } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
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

export default function LegalDocumentsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');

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

  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        title="Legal Documents"
        subtitle="SRC Constitution, Handbooks & Policies"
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
            <View
              style={[
                styles.searchBox,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Search size={18} color={theme.mutedText} strokeWidth={1.9} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search constitution, student handbook, policy..."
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
              <Scale size={28} color={theme.mutedText} strokeWidth={1.6} />
              <Text
                style={[
                  styles.emptyTitle,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                No legal documents yet
              </Text>
              <Text
                style={[
                  styles.emptyBody,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Official SRC constitutions, judicial board rulings, and student handbooks will
                appear here.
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
