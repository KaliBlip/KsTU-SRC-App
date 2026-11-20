import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * Universal Link / App Link handler for `https://src-kstu.com/a/:id`
 * and `kstusrc://a/:id` — immediately forwards to `/announcement/[id]`.
 */
export default function SharedAnnouncementRedirect() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Redirect
      href={{
        pathname: '/announcement/[id]',
        params: { id: String(id ?? '') },
      }}
    />
  );
}
