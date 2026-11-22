import { Tabs } from 'expo-router';
import { Clapperboard, Flame, Home, MapPin } from 'lucide-react-native';

import { FloatingPillTabBar, type TabIconMap } from '@/components/ui/FloatingPillTabBar';

const HUB_ICONS: TabIconMap = {
  index: Home,
  clips: Clapperboard,
  trending: Flame,
  map: MapPin,
};

export default function HubTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingPillTabBar {...props} icons={HUB_ICONS} />}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="clips" options={{ title: 'Clips' }} />
      <Tabs.Screen name="trending" options={{ title: 'Trending' }} />
      <Tabs.Screen name="map" options={{ title: 'Map' }} />
      <Tabs.Screen name="notices" options={{ title: 'Notices', href: null }} />
    </Tabs>
  );
}
