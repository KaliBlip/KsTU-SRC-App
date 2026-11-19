import { useQuery } from '@tanstack/react-query';

import { fetchClaimApplications } from '@/api/services';
import {
  ApplicationStatusScreen,
  type StatusListItem,
} from '@/components/ApplicationStatusScreen';
import { serviceKeys } from '@/hooks/use-services';

export default function ClaimStatusScreen() {
  const query = useQuery<StatusListItem[], Error>({
    queryKey: serviceKeys.claimApps,
    queryFn: async () => {
      const claims = await fetchClaimApplications();
      return claims.map((c) => ({
        id: c.id,
        title: c.claim_name ?? 'Insurance Claim',
        subtitle: c.name_of_deceased
          ? `Deceased: ${c.name_of_deceased}`
          : null,
        status: c.application_status,
        rejectionReason: c.rejection_reason,
        createdAt: c.created_at,
      }));
    },
  });

  return (
    <ApplicationStatusScreen
      title="Claim Status"
      subtitle="Insurance Claims · Tracking"
      emptyMessage="You haven't submitted any insurance claims yet."
      query={query}
    />
  );
}
