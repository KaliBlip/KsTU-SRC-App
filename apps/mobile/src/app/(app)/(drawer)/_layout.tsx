import { Drawer } from 'expo-router/drawer';

import { DrawerContent } from '@/components/DrawerContent';

export const unstable_settings = {
  anchor: '(hub)',
};

export default function DrawerLayout() {
  return (
    <Drawer
      backBehavior="history"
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
      <Drawer.Screen
        name="map"
        options={{ title: 'Campus Map', swipeEnabled: false }}
      />
      <Drawer.Screen name="(resources)" options={{ title: 'Resources' }} />
      <Drawer.Screen name="welfare" options={{ title: 'Scholarship and Insurance' }} />
      <Drawer.Screen name="profile" options={{ title: 'My Profile' }} />
      <Drawer.Screen name="executives" options={{ title: 'SRC Executives' }} />
      <Drawer.Screen name="about" options={{ title: 'About KsTU SRC' }} />
    </Drawer>
  );
}
