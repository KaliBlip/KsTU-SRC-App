import { Tabs } from 'expo-router';
import {
  ClipboardCheck,
  FilePlus2,
  FileText,
  Home,
} from '@/components/ui/icons';

import { FloatingPillTabBar, type TabIconMap } from '@/components/ui/FloatingPillTabBar';

const WELFARE_ICONS: TabIconMap = {
  index: Home,
  apply: FilePlus2,
  status: ClipboardCheck,
  forms: FileText,
};

export default function WelfareTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingPillTabBar {...props} icons={WELFARE_ICONS} />}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="apply" options={{ title: 'Apply' }} />
      <Tabs.Screen name="status" options={{ title: 'Status' }} />
      <Tabs.Screen name="forms" options={{ title: 'Forms' }} />
    </Tabs>
  );
}
