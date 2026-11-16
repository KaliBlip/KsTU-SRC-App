import { useQuery } from '@tanstack/react-query';

import { fetchScholarshipApplications } from '@/api/services';
import {
  ApplicationStatusScreen,
  type StatusListItem,
} from '@/components/ApplicationStatusScreen';
import { serviceKeys } from '@/hooks/use-services';

export default function ScholarshipStatusScreen() {
  const query = useQuery<StatusListItem[], Error>({
    queryKey: serviceKeys.scholarshipApps,
    queryFn: async () => {
      const apps = await fetchScholarshipApplications();
      return apps.map((a) => ({
        id: a.id,
        title: a.scholarship_name ?? 'Scholarship Application',
        subtitle: a.parent_guardian_name
          ? `Guardian: ${a.parent_guardian_name}`
          : null,
        status: a.application_status,
        rejectionReason: a.rejection_reason,
        createdAt: a.created_at,
      }));
    },
  });

  return (
    <ApplicationStatusScreen
      title="Application Status"
      subtitle="Scholarships · Tracking"
      emptyMessage="You haven't submitted any scholarship applications yet."
      query={query}
    />
  );
}
