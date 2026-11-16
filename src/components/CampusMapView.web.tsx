import { StyleSheet, Text, View } from 'react-native';

import type { CampusLandmark } from '@/api/types';
import { roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

export function CampusMapView({
  landmarks,
}: {
  landmarks: CampusLandmark[];
  selectedId: number | null;
  onSelectLandmark: (id: number | null) => void;
  onOpenDirections: (item: CampusLandmark) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.wrap, { backgroundColor: theme.surfaceSubtle }]}>
      <Text
        style={[
          styles.text,
          { color: theme.secondary, fontFamily: roofiTypography.fontFamily.body },
        ]}>
        Interactive map is available on iOS & Android ({landmarks.length} landmarks).
        Switch to Grid view to browse on web.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: roofiSpacing[6],
  },
  text: { fontSize: 14, textAlign: 'center' },
});
