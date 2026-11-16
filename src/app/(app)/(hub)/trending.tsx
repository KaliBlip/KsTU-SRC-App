import { FeaturePlaceholder } from '@/components/ui/FeaturePlaceholder';

export default function TrendingScreen() {
  return (
    <FeaturePlaceholder
      title="Trending News"
      subtitle="Campus Hub · Updates"
      description="Latest campus stories, highlights, and key moments."
      endpointHint="GET /announcements/trending-news?page=N"
    />
  );
}
