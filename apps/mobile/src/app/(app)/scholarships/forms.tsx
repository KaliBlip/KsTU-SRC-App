import { FormsDownloadScreen } from '@/components/FormsDownloadScreen';
import { useScholarshipTypes } from '@/hooks/use-services';

export default function ScholarshipFormsScreen() {
  const query = useScholarshipTypes();
  return (
    <FormsDownloadScreen
      title="Scholarship Forms"
      subtitle="Scholarships · Downloads"
      query={query}
    />
  );
}
