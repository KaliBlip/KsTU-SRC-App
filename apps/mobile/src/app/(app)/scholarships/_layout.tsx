import { Tabs } from 'expo-router';
import { Award, FileText, GraduationCap } from 'lucide-react-native';

import { FloatingPillTabBar, type TabIconMap } from '@/components/ui/FloatingPillTabBar';

const SCHOLARSHIP_ICONS: TabIconMap = {
  index: GraduationCap,
  status: Award,
  forms: FileText,
};

export default function ScholarshipsTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => (
        <FloatingPillTabBar {...props} icons={SCHOLARSHIP_ICONS} showHomeTab />
      )}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Apply' }} />
      <Tabs.Screen name="status" options={{ title: 'Status' }} />
      <Tabs.Screen name="forms" options={{ title: 'Forms' }} />
    </Tabs>
  );
}
