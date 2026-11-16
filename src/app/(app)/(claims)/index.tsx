import { FeaturePlaceholder } from '@/components/ui/FeaturePlaceholder';

export default function ApplyClaimScreen() {
  return (
    <FeaturePlaceholder
      title="Insurance Claims"
      subtitle="Student Services · Apply"
      description="Submit bereavement or medical insurance claims with supporting documentation."
      endpointHint="GET /claims/types"
    />
  );
}
