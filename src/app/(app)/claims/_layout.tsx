import { Tabs } from 'expo-router';
import { FileText, HeartHandshake, ShieldCheck } from 'lucide-react-native';

import { FloatingPillTabBar, type TabIconMap } from '@/components/ui/FloatingPillTabBar';

const CLAIMS_ICONS: TabIconMap = {
  index: HeartHandshake,
  status: ShieldCheck,
  forms: FileText,
};

export default function ClaimsTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => (
        <FloatingPillTabBar {...props} icons={CLAIMS_ICONS} showHomeTab />
      )}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Apply' }} />
      <Tabs.Screen name="status" options={{ title: 'Status' }} />
      <Tabs.Screen name="forms" options={{ title: 'Forms' }} />
    </Tabs>
  );
}
