import {
  Agreement02Icon,
  Alert02Icon,
  AlertCircleIcon,
  AlertSquareIcon,
  ArrowAllDirectionIcon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  BookOpen01Icon,
  Cancel01Icon,
  CancelCircleIcon,
  CheckmarkSquare02Icon,
  ClapperboardIcon,
  DashboardSquare01Icon,
  Delete02Icon,
  File02Icon,
  FileVerifiedIcon,
  Folder02Icon,
  InformationCircleIcon,
  Key01Icon,
  Layers01Icon,
  LinkSquare02Icon,
  Loading03Icon,
  Location01Icon,
  Megaphone01Icon,
  Menu01Icon,
  Mortarboard02Icon,
  Notification01Icon,
  PencilEdit01Icon,
  PencilEdit02Icon,
  PinIcon,
  PinOffIcon,
  PlusSignIcon,
  PrinterIcon,
  RotateClockwiseIcon,
  Search01Icon,
  SecurityCheckIcon,
  ShieldEnergyIcon,
  SidebarLeft01Icon,
  SidebarLeftIcon,
  SlidersHorizontalIcon,
  StarIcon,
  TextIcon,
  Tick01Icon,
  Upload01Icon,
  UserAdd01Icon,
  UserMultipleIcon,
  UserRemove01Icon,
  UserSettings01Icon,
  ViewIcon,
  ViewOffSlashIcon,
  VolumeMute02Icon,
  ZoomInAreaIcon,
  ZoomOutAreaIcon,
} from '@hugeicons/core-free-icons';
import {
  HugeiconsIcon,
  type HugeiconsIconProps,
  type IconSvgElement,
} from '@hugeicons/react';
import React from 'react';

export type AppIconProps = Omit<HugeiconsIconProps, 'icon' | 'size'> & {
  size?: number;
};
export type AppIcon = React.FC<AppIconProps>;

function createHugeIcon(iconData: IconSvgElement, displayName: string): AppIcon {
  const IconComponent: AppIcon = ({
    size = 20,
    color = 'currentColor',
    strokeWidth = 1.75,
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

export const AlertCircle = createHugeIcon(AlertCircleIcon, 'AlertCircle');
export const AlertTriangle = createHugeIcon(Alert02Icon, 'AlertTriangle');
export const ArrowLeft = createHugeIcon(ArrowLeft01Icon, 'ArrowLeft');
export const Bell = createHugeIcon(Notification01Icon, 'Bell');
export const BookOpen = createHugeIcon(BookOpen01Icon, 'BookOpen');
export const Check = createHugeIcon(Tick01Icon, 'Check');
export const CheckSquare = createHugeIcon(CheckmarkSquare02Icon, 'CheckSquare');
export const ChevronDown = createHugeIcon(ArrowDown01Icon, 'ChevronDown');
export const ChevronLeft = createHugeIcon(ArrowLeft01Icon, 'ChevronLeft');
export const Clapperboard = createHugeIcon(ClapperboardIcon, 'Clapperboard');
export const Edit = createHugeIcon(PencilEdit02Icon, 'Edit');
export const ExternalLink = createHugeIcon(LinkSquare02Icon, 'ExternalLink');
export const Eye = createHugeIcon(ViewIcon, 'Eye');
export const EyeOff = createHugeIcon(ViewOffSlashIcon, 'EyeOff');
export const FileCheck2 = createHugeIcon(FileVerifiedIcon, 'FileCheck2');
export const FileText = createHugeIcon(File02Icon, 'FileText');
export const FolderOpen = createHugeIcon(Folder02Icon, 'FolderOpen');
export const GraduationCap = createHugeIcon(Mortarboard02Icon, 'GraduationCap');
export const HeartHandshake = createHugeIcon(Agreement02Icon, 'HeartHandshake');
export const Info = createHugeIcon(InformationCircleIcon, 'Info');
export const KeyRound = createHugeIcon(Key01Icon, 'KeyRound');
export const Layers = createHugeIcon(Layers01Icon, 'Layers');
export const LayoutDashboard = createHugeIcon(DashboardSquare01Icon, 'LayoutDashboard');
export const Loader2 = createHugeIcon(Loading03Icon, 'Loader2');
export const MapPin = createHugeIcon(Location01Icon, 'MapPin');
export const Megaphone = createHugeIcon(Megaphone01Icon, 'Megaphone');
export const Menu = createHugeIcon(Menu01Icon, 'Menu');
export const MessageSquareWarning = createHugeIcon(AlertSquareIcon, 'MessageSquareWarning');
export const Move = createHugeIcon(ArrowAllDirectionIcon, 'Move');
export const PanelLeftClose = createHugeIcon(SidebarLeft01Icon, 'PanelLeftClose');
export const PanelLeftOpen = createHugeIcon(SidebarLeftIcon, 'PanelLeftOpen');
export const Pencil = createHugeIcon(PencilEdit01Icon, 'Pencil');
export const Pin = createHugeIcon(PinIcon, 'Pin');
export const PinOff = createHugeIcon(PinOffIcon, 'PinOff');
export const Plus = createHugeIcon(PlusSignIcon, 'Plus');
export const Printer = createHugeIcon(PrinterIcon, 'Printer');
export const RotateCcw = createHugeIcon(RotateClockwiseIcon, 'RotateCcw');
export const Search = createHugeIcon(Search01Icon, 'Search');
export const ShieldAlert = createHugeIcon(ShieldEnergyIcon, 'ShieldAlert');
export const ShieldCheck = createHugeIcon(SecurityCheckIcon, 'ShieldCheck');
export const SlidersHorizontal = createHugeIcon(SlidersHorizontalIcon, 'SlidersHorizontal');
export const Star = createHugeIcon(StarIcon, 'Star');
export const Trash2 = createHugeIcon(Delete02Icon, 'Trash2');
export const Type = createHugeIcon(TextIcon, 'Type');
export const Upload = createHugeIcon(Upload01Icon, 'Upload');
export const UserCog = createHugeIcon(UserSettings01Icon, 'UserCog');
export const UserMinus = createHugeIcon(UserRemove01Icon, 'UserMinus');
export const UserPlus = createHugeIcon(UserAdd01Icon, 'UserPlus');
export const Users = createHugeIcon(UserMultipleIcon, 'Users');
export const VolumeX = createHugeIcon(VolumeMute02Icon, 'VolumeX');
export const X = createHugeIcon(Cancel01Icon, 'X');
export const XCircle = createHugeIcon(CancelCircleIcon, 'XCircle');
export const ZoomIn = createHugeIcon(ZoomInAreaIcon, 'ZoomIn');
export const ZoomOut = createHugeIcon(ZoomOutAreaIcon, 'ZoomOut');
