import { AnnouncementListScreen } from '@/components/AnnouncementListScreen';
import { useTrendingNews } from '@/hooks/use-announcements';

export default function TrendingScreen() {
  const query = useTrendingNews();
  return (
    <AnnouncementListScreen
      title="Trending News"
      leftMode="none"
      scrollTopTabName="trending"
      query={query}
    />
  );
}
