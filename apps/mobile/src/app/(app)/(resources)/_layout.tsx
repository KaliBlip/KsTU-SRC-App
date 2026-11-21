import { Tabs } from 'expo-router';
import { BookOpen, FolderDown, Home, Scale } from 'lucide-react-native';

import { FloatingPillTabBar, type TabIconMap } from '@/components/ui/FloatingPillTabBar';

const RESOURCES_ICONS: TabIconMap = {
  index: Home,
  'past-questions': BookOpen,
  legal: Scale,
  library: FolderDown,
};

export default function ResourcesTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingPillTabBar {...props} icons={RESOURCES_ICONS} />}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="past-questions" options={{ title: 'Past Qs' }} />
      <Tabs.Screen name="legal" options={{ title: 'Legal' }} />
      <Tabs.Screen name="library" options={{ title: 'Library' }} />
    </Tabs>
  );
}
