import { FormsDownloadScreen } from '@/components/FormsDownloadScreen';
import { useClaimTypes } from '@/hooks/use-services';

export default function ClaimFormsScreen() {
  const query = useClaimTypes();
  return (
    <FormsDownloadScreen
      title="Claim Forms"
      subtitle="Insurance Claims · Downloads"
      query={query}
    />
  );
}
