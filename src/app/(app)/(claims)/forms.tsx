import { FeaturePlaceholder } from '@/components/ui/FeaturePlaceholder';

export default function ClaimFormsScreen() {
  return (
    <FeaturePlaceholder
      title="Claim Forms"
      subtitle="Insurance Claims · Downloads"
      description="Download official insurance claim PDF forms and share or print them cleanly."
      endpointHint="GET /claims/types (pdf_file_url)"
    />
  );
}
