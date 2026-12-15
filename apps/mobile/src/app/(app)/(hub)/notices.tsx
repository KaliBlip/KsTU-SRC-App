import { AnnouncementListScreen } from '@/components/AnnouncementListScreen';
import { useNoticeBoard } from '@/hooks/use-announcements';

export default function NoticesScreen() {
  const query = useNoticeBoard();
  return (
    <AnnouncementListScreen
      title="Notice Board"
      subtitle="Campus Social · Official"
      leftMode="back"
      query={query}
    />
  );
}
