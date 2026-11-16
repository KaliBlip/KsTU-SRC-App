import { Tabs } from 'expo-router';
import { Flame, Home, MapPin, Megaphone } from 'lucide-react-native';

import { FloatingPillTabBar, type TabIconMap } from '@/components/ui/FloatingPillTabBar';

const HUB_ICONS: TabIconMap = {
  index: Home,
  notices: Megaphone,
  trending: Flame,
  map: MapPin,
};

export default function HubTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingPillTabBar {...props} icons={HUB_ICONS} />}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="notices" options={{ title: 'Notices' }} />
      <Tabs.Screen name="trending" options={{ title: 'Trending' }} />
      <Tabs.Screen name="map" options={{ title: 'Map' }} />
    </Tabs>
  );
}
