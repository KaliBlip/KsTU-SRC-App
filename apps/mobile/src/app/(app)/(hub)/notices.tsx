import { AnnouncementListScreen } from '@/components/AnnouncementListScreen';
import { useNoticeBoard } from '@/hooks/use-announcements';

export default function NoticesScreen() {
  const query = useNoticeBoard();
  return (
    <AnnouncementListScreen
      title="Notice Board"
      subtitle="Campus Hub · Official"
      query={query}
    />
  );
}
