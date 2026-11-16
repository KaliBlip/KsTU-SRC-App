import { FeaturePlaceholder } from '@/components/ui/FeaturePlaceholder';

export default function NoticesScreen() {
  return (
    <FeaturePlaceholder
      title="Notice Board"
      subtitle="Campus Hub · Official"
      description="Paginated SRC announcements and official university notices."
      endpointHint="GET /announcements/notice-board?page=N"
    />
  );
}
