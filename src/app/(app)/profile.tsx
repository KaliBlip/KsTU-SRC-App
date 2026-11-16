import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import { roofiSpacing, roofiTypography } from '@/constants/theme';
import { formatIndexNumber } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

export default function ProfileScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);

  const rows = [
    { label: 'Full Name', value: user?.name?.trim() || '—' },
    { label: 'Index Number', value: formatIndexNumber(user?.index_no) || '—' },
    { label: 'Student Email', value: user?.email || '—' },
    { label: 'Phone', value: user?.phone || '—' },
    { label: 'Faculty', value: user?.faculty_name || '—' },
    { label: 'Department', value: user?.dept_name || '—' },
    { label: 'Programme', value: user?.program_name || '—' },
    { label: 'Level', value: user?.current_level || '—' },
  ];

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top']}>
      <TopHeader title="My Profile" subtitle="Account · Student Record" />
      <ScrollView contentContainerStyle={styles.content}>
        <SurfaceCard style={styles.card}>
          {rows.map((row, idx) => (
            <View
              key={row.label}
              style={[
                styles.row,
                idx < rows.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: theme.divider,
                  paddingBottom: roofiSpacing[3],
                },
              ]}>
              <Text
                style={[
                  styles.label,
                  {
                    color: theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                {row.label}
              </Text>
              <Text
                style={[
                  styles.value,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                {row.value}
              </Text>
            </View>
          ))}
        </SurfaceCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: roofiSpacing[5] },
  card: { gap: roofiSpacing[3] },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: roofiSpacing[3],
  },
  label: { fontSize: 13 },
  value: { fontSize: 13, flexShrink: 1, textAlign: 'right' },
});
