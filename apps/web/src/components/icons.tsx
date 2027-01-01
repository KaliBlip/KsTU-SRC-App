import {
  ArrowRight01Icon,
  ArrowRightDoubleIcon,
  Cancel01Icon,
  Image01Icon,
  LinkSquare02Icon,
  Location01Icon,
  Menu01Icon,
  Notification01Icon,
  UserCircleIcon,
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

export const ArrowRight = createHugeIcon(ArrowRight01Icon, 'ArrowRight');
export const Bell = createHugeIcon(Notification01Icon, 'Bell');
export const ChevronsRight = createHugeIcon(ArrowRightDoubleIcon, 'ChevronsRight');
export const ExternalLink = createHugeIcon(LinkSquare02Icon, 'ExternalLink');
export const ImageIcon = createHugeIcon(Image01Icon, 'ImageIcon');
export const MapPin = createHugeIcon(Location01Icon, 'MapPin');
export const Menu = createHugeIcon(Menu01Icon, 'Menu');
export const UserRound = createHugeIcon(UserCircleIcon, 'UserRound');
export const X = createHugeIcon(Cancel01Icon, 'X');
