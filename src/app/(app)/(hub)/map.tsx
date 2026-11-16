import { FeaturePlaceholder } from '@/components/ui/FeaturePlaceholder';

export default function CampusMapScreen() {
  return (
    <FeaturePlaceholder
      title="Campus Map"
      subtitle="Main & Adako Campuses"
      description="Browse campus landmarks, sub-places, and launch turn-by-turn directions."
      endpointHint="GET /campus-map/main-campus-landmarks"
    />
  );
}
