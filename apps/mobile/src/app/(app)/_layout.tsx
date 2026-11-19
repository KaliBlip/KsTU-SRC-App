import { Drawer } from 'expo-router/drawer';
import { useEffect } from 'react';

import { DrawerContent } from '@/components/DrawerContent';
import { useMe } from '@/hooks/use-auth';
import { markNavigationNotReady, markNavigationReady } from '@/services/push';

export const unstable_settings = {
  anchor: '(hub)',
};

export default function AppLayout() {
  // Refresh profile in the background on every launch (token is never touched).
  useMe();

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
      <Drawer.Screen name="(hub)" options={{ title: 'Campus Hub' }} />
      <Drawer.Screen name="scholarships" options={{ title: 'Scholarships' }} />
      <Drawer.Screen name="claims" options={{ title: 'Insurance Claims' }} />
      <Drawer.Screen name="profile" options={{ title: 'My Profile' }} />
      <Drawer.Screen name="update-password" options={{ title: 'Update Password' }} />
      <Drawer.Screen name="about" options={{ title: 'About KsTU SRC' }} />
      <Drawer.Screen
        name="announcement/[id]"
        options={{
          title: 'Announcement',
          drawerItemStyle: { display: 'none' },
        }}
      />
    </Drawer>
  );
}
