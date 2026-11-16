import { FeaturePlaceholder } from '@/components/ui/FeaturePlaceholder';

export default function UpdatePasswordScreen() {
  return (
    <FeaturePlaceholder
      title="Update Password"
      subtitle="Account · Security"
      description="Change your student portal password securely."
      endpointHint="POST /update-password"
      hasTabBar={false}
    />
  );
}
