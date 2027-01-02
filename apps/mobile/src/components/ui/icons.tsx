import {
  Agreement02Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowMoveDownRightIcon,
  ArrowRight01Icon,
  ArrowRightDoubleIcon,
  ArrowTurnBackwardIcon,
  ArrowUp01Icon,
  ArrowUp02Icon,
  ArrowUpRight01Icon,
  BarChartIcon,
  BookOpen01Icon,
  Building02Icon,
  Calendar01Icon,
  Calendar02Icon,
  Call02Icon,
  Camera01Icon,
  Cancel01Icon,
  CheckListIcon,
  CheckmarkCircle02Icon,
  ClapperboardIcon,
  Clock01Icon,
  Copy01Icon,
  DashboardSquare01Icon,
  Delete02Icon,
  Download01Icon,
  FavouriteIcon,
  File02Icon,
  FileAddIcon,
  FileUploadIcon,
  FireIcon,
  Flag02Icon,
  FolderDownloadIcon,
  Globe02Icon,
  Gps01Icon,
  HashtagIcon,
  Home01Icon,
  Image01Icon,
  InboxIcon,
  InformationCircleIcon,
  JusticeScale01Icon,
  Key01Icon,
  Layers01Icon,
  LeftToRightListBulletIcon,
  LinkSquare02Icon,
  Location01Icon,
  Logout01Icon,
  Mail01Icon,
  MapsIcon,
  Megaphone01Icon,
  Menu01Icon,
  Message01Icon,
  Mic01Icon,
  Moon02Icon,
  Mortarboard02Icon,
  Navigation03Icon,
  Notification01Icon,
  Notification03Icon,
  NotificationOff01Icon,
  PauseIcon,
  PencilEdit02Icon,
  PinIcon,
  PlayIcon,
  PlusSignIcon,
  RefreshIcon,
  RotateClockwiseIcon,
  Search01Icon,
  SecurityCheckIcon,
  SentIcon,
  Share08Icon,
  ShieldEnergyIcon,
  SparklesIcon,
  SquareLock02Icon,
  SquareLockPasswordIcon,
  StarIcon,
  Sun03Icon,
  Tick01Icon,
  UnavailableIcon,
  UserAdd01Icon,
  UserIcon,
  UserMultipleIcon,
  UserRemove01Icon,
  Video01Icon,
  ViewIcon,
  VolumeMute02Icon,
  WifiOff01Icon,
} from '@hugeicons/core-free-icons';
import {
  HugeiconsIcon,
  type HugeiconsProps,
  type IconSvgElement,
} from '@hugeicons/react-native';
import React from 'react';

export type AppIconProps = Omit<HugeiconsProps, 'icon' | 'size'> & {
  size?: number;
};
export type AppIcon = React.FC<AppIconProps>;

function createHugeIcon(iconData: IconSvgElement, displayName: string): AppIcon {
  const IconComponent: AppIcon = ({
    size = 24,
    color = 'currentColor',
    strokeWidth = 1.8,
    ...rest
  }) => (
    <HugeiconsIcon
      icon={iconData}
      size={size}
      color={color}
      strokeWidth={strokeWidth}
      {...rest}
    />
  );
  IconComponent.displayName = displayName;
  return IconComponent;
}

export const ArrowRight = createHugeIcon(ArrowRight01Icon, 'ArrowRight');
export const ArrowUp = createHugeIcon(ArrowUp02Icon, 'ArrowUp');
export const ArrowUpRight = createHugeIcon(ArrowUpRight01Icon, 'ArrowUpRight');
export const Ban = createHugeIcon(UnavailableIcon, 'Ban');
export const BarChart3 = createHugeIcon(BarChartIcon, 'BarChart3');
export const Bell = createHugeIcon(Notification01Icon, 'Bell');
export const BellOff = createHugeIcon(NotificationOff01Icon, 'BellOff');
export const BellRing = createHugeIcon(Notification03Icon, 'BellRing');
export const BookOpen = createHugeIcon(BookOpen01Icon, 'BookOpen');
export const Building2 = createHugeIcon(Building02Icon, 'Building2');
export const Calendar = createHugeIcon(Calendar01Icon, 'Calendar');
export const CalendarClock = createHugeIcon(Calendar02Icon, 'CalendarClock');
export const Camera = createHugeIcon(Camera01Icon, 'Camera');
export const Check = createHugeIcon(Tick01Icon, 'Check');
export const CheckCircle2 = createHugeIcon(CheckmarkCircle02Icon, 'CheckCircle2');
export const ChevronDown = createHugeIcon(ArrowDown01Icon, 'ChevronDown');
export const ChevronLeft = createHugeIcon(ArrowLeft01Icon, 'ChevronLeft');
export const ChevronRight = createHugeIcon(ArrowRight01Icon, 'ChevronRight');
export const ChevronUp = createHugeIcon(ArrowUp01Icon, 'ChevronUp');
export const ChevronsRight = createHugeIcon(ArrowRightDoubleIcon, 'ChevronsRight');
export const Clapperboard = createHugeIcon(ClapperboardIcon, 'Clapperboard');
export const ClipboardCheck = createHugeIcon(CheckListIcon, 'ClipboardCheck');
export const Clock = createHugeIcon(Clock01Icon, 'Clock');
export const Copy = createHugeIcon(Copy01Icon, 'Copy');
export const CornerDownRight = createHugeIcon(ArrowMoveDownRightIcon, 'CornerDownRight');
export const Download = createHugeIcon(Download01Icon, 'Download');
export const Edit = createHugeIcon(PencilEdit02Icon, 'Edit');
export const ExternalLink = createHugeIcon(LinkSquare02Icon, 'ExternalLink');
export const Eye = createHugeIcon(ViewIcon, 'Eye');
export const FilePlus2 = createHugeIcon(FileAddIcon, 'FilePlus2');
export const FileText = createHugeIcon(File02Icon, 'FileText');
export const FileUp = createHugeIcon(FileUploadIcon, 'FileUp');
export const Flag = createHugeIcon(Flag02Icon, 'Flag');
export const Flame = createHugeIcon(FireIcon, 'Flame');
export const FolderDown = createHugeIcon(FolderDownloadIcon, 'FolderDown');
export const Globe = createHugeIcon(Globe02Icon, 'Globe');
export const GraduationCap = createHugeIcon(Mortarboard02Icon, 'GraduationCap');
export const Hash = createHugeIcon(HashtagIcon, 'Hash');
export const Heart = createHugeIcon(FavouriteIcon, 'Heart');
export const HeartHandshake = createHugeIcon(Agreement02Icon, 'HeartHandshake');
export const Home = createHugeIcon(Home01Icon, 'Home');
export const Image = createHugeIcon(Image01Icon, 'Image');
export const Inbox = createHugeIcon(InboxIcon, 'Inbox');
export const Info = createHugeIcon(InformationCircleIcon, 'Info');
export const KeyRound = createHugeIcon(Key01Icon, 'KeyRound');
export const Layers = createHugeIcon(Layers01Icon, 'Layers');
export const LayoutDashboard = createHugeIcon(DashboardSquare01Icon, 'LayoutDashboard');
export const LayoutList = createHugeIcon(LeftToRightListBulletIcon, 'LayoutList');
export const LocateFixed = createHugeIcon(Gps01Icon, 'LocateFixed');
export const Lock = createHugeIcon(SquareLock02Icon, 'Lock');
export const LockKeyhole = createHugeIcon(SquareLockPasswordIcon, 'LockKeyhole');
export const LogOut = createHugeIcon(Logout01Icon, 'LogOut');
export const Mail = createHugeIcon(Mail01Icon, 'Mail');
export const Map = createHugeIcon(MapsIcon, 'Map');
export const MapPin = createHugeIcon(Location01Icon, 'MapPin');
export const Megaphone = createHugeIcon(Megaphone01Icon, 'Megaphone');
export const Menu = createHugeIcon(Menu01Icon, 'Menu');
export const MessageCircle = createHugeIcon(Message01Icon, 'MessageCircle');
export const Mic = createHugeIcon(Mic01Icon, 'Mic');
export const Moon = createHugeIcon(Moon02Icon, 'Moon');
export const Navigation = createHugeIcon(Navigation03Icon, 'Navigation');
export const Pause = createHugeIcon(PauseIcon, 'Pause');
export const Phone = createHugeIcon(Call02Icon, 'Phone');
export const Pin = createHugeIcon(PinIcon, 'Pin');
export const Play = createHugeIcon(PlayIcon, 'Play');
export const Plus = createHugeIcon(PlusSignIcon, 'Plus');
export const RefreshCw = createHugeIcon(RefreshIcon, 'RefreshCw');
export const Reply = createHugeIcon(ArrowTurnBackwardIcon, 'Reply');
export const RotateCcw = createHugeIcon(RotateClockwiseIcon, 'RotateCcw');
export const Scale = createHugeIcon(JusticeScale01Icon, 'Scale');
export const Search = createHugeIcon(Search01Icon, 'Search');
export const Send = createHugeIcon(SentIcon, 'Send');
export const Share2 = createHugeIcon(Share08Icon, 'Share2');
export const ShieldAlert = createHugeIcon(ShieldEnergyIcon, 'ShieldAlert');
export const ShieldCheck = createHugeIcon(SecurityCheckIcon, 'ShieldCheck');
export const Sparkles = createHugeIcon(SparklesIcon, 'Sparkles');
export const Star = createHugeIcon(StarIcon, 'Star');
export const Sun = createHugeIcon(Sun03Icon, 'Sun');
export const Trash2 = createHugeIcon(Delete02Icon, 'Trash2');
export const User = createHugeIcon(UserIcon, 'User');
export const UserMinus = createHugeIcon(UserRemove01Icon, 'UserMinus');
export const UserPlus = createHugeIcon(UserAdd01Icon, 'UserPlus');
export const Users = createHugeIcon(UserMultipleIcon, 'Users');
export const Video = createHugeIcon(Video01Icon, 'Video');
export const VolumeX = createHugeIcon(VolumeMute02Icon, 'VolumeX');
export const WifiOff = createHugeIcon(WifiOff01Icon, 'WifiOff');
export const X = createHugeIcon(Cancel01Icon, 'X');
