import { FeaturePlaceholder } from '@/components/ui/FeaturePlaceholder';

export default function ScholarshipFormsScreen() {
  return (
    <FeaturePlaceholder
      title="Scholarship Forms"
      subtitle="Scholarships · Downloads"
      description="Download official scholarship PDF forms and open them directly via the system share sheet."
      endpointHint="GET /scholarships/types (pdf_file_url)"
    />
  );
}
