import { Drawer } from 'expo-router/drawer';
import { useEffect } from 'react';

import { DrawerContent } from '@/components/DrawerContent';
import { useMe } from '@/hooks/use-auth';
import { useChatChannelsRealtime } from '@/hooks/use-chat';
import { markNavigationNotReady, markNavigationReady } from '@/services/push';

export const unstable_settings = {
  anchor: '(hub)',
};

export default function AppLayout() {
  // Refresh profile in the background on every launch (token is never touched).
  useMe();
  // Single app-wide realtime subscription for chat channel updates & unread counts.
  useChatChannelsRealtime();

  useEffect(() => {
    markNavigationReady();
    return markNavigationNotReady;
  }, []);

  return (
    <Drawer
      drawerContent={(props) => <DrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        drawerStyle: {
          width: 300,
          borderTopRightRadius: 28,
          borderBottomRightRadius: 28,
          overflow: 'hidden',
          backgroundColor: 'transparent',
        },
      }}>
      <Drawer.Screen name="(hub)" options={{ title: 'Campus Social' }} />
      <Drawer.Screen name="map" options={{ title: 'Campus Map' }} />
      <Drawer.Screen name="(resources)" options={{ title: 'Resources' }} />
      <Drawer.Screen name="welfare" options={{ title: 'Scholarship and Insurance' }} />
      <Drawer.Screen name="profile" options={{ title: 'My Profile' }} />
      <Drawer.Screen
        name="edit-profile"
        options={{
          title: 'Edit Profile',
          drawerItemStyle: { display: 'none' },
        }}
      />
      <Drawer.Screen name="executives" options={{ title: 'SRC Executives' }} />
      <Drawer.Screen name="about" options={{ title: 'About KsTU SRC' }} />
      <Drawer.Screen
        name="announcement/[id]"
        options={{
          title: 'Announcement',
          drawerItemStyle: { display: 'none' },
        }}
      />
      <Drawer.Screen
        name="chat/[channelId]/index"
        options={{
          title: 'Group Chat',
          drawerItemStyle: { display: 'none' },
        }}
      />
      <Drawer.Screen
        name="chat/[channelId]/settings"
        options={{
          title: 'Channel Settings',
          drawerItemStyle: { display: 'none' },
        }}
      />
    </Drawer>
  );
}
