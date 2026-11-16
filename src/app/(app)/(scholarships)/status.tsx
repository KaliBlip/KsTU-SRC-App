import { FeaturePlaceholder } from '@/components/ui/FeaturePlaceholder';

export default function ScholarshipStatusScreen() {
  return (
    <FeaturePlaceholder
      title="Application Status"
      subtitle="Scholarships · Tracking"
      description="Track the review progress (Pending, Approved, Rejected) of your submitted scholarship applications."
      endpointHint="GET /scholarships/applications"
    />
  );
}
