import { Tabs } from 'expo-router';
import { Clapperboard, Flame, Home, MessageCircle } from 'lucide-react-native';

import { FloatingPillTabBar, type TabIconMap } from '@/components/ui/FloatingPillTabBar';
import { useChatChannels } from '@/hooks/use-chat';

const HUB_ICONS: TabIconMap = {
  index: Home,
  clips: Clapperboard,
  trending: Flame,
  chats: MessageCircle,
};

export default function HubTabsLayout() {
  const { totalUnread } = useChatChannels();

  return (
    <Tabs
      tabBar={(props) => (
        <FloatingPillTabBar
          {...props}
          icons={HUB_ICONS}
          badges={{ chats: totalUnread }}
        />
      )}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="clips" options={{ title: 'Clips' }} />
      <Tabs.Screen name="trending" options={{ title: 'Trending' }} />
      <Tabs.Screen name="chats" options={{ title: 'Chats' }} />
      <Tabs.Screen name="map" options={{ title: 'Campus Map', href: null }} />
      <Tabs.Screen name="notices" options={{ title: 'Notices', href: null }} />
    </Tabs>
  );
}
