import { FeaturePlaceholder } from '@/components/ui/FeaturePlaceholder';

export default function ApplyScholarshipScreen() {
  return (
    <FeaturePlaceholder
      title="Scholarships"
      subtitle="Student Services · Apply"
      description="Browse active SRC scholarship programmes and submit multi-step applications with document uploads."
      endpointHint="GET /scholarships/types"
    />
  );
}
