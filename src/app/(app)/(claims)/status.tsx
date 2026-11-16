import { FeaturePlaceholder } from '@/components/ui/FeaturePlaceholder';

export default function ClaimStatusScreen() {
  return (
    <FeaturePlaceholder
      title="Claim Status"
      subtitle="Insurance Claims · Tracking"
      description="Monitor your submitted insurance claims and review feedback from the SRC welfare board."
      endpointHint="GET /claims/applications"
    />
  );
}
