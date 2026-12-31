import type { ImageContentPosition } from 'expo-image';

export interface SrcExecutive {
  name: string;
  role: string;
  image: number;
  imagePosition?: ImageContentPosition;
}

export const SRC_EXECUTIVES: SrcExecutive[] = [
  {
    name: 'H.E. Nana Adu Asare',
    role: 'SRC President',
    image: require('@/assets/images/executives/nana.jpeg'),
    imagePosition: 'top',
  },
  {
    name: 'Rt. Hon. Empress Shaddai Molson Gattor',
    role: 'Speaker of Parliament',
    image: require('@/assets/images/executives/empress.jpeg'),
    imagePosition: 'center',
  },
  {
    name: 'H.E. Ohene Gyamerah Eugene',
    role: 'SRC Vice President',
    image: require('@/assets/images/executives/ohene.jpeg'),
    imagePosition: 'top',
  },
  {
    name: 'His Lordship Opoku Acheampong Nana',
    role: 'SRC Chief Justice',
    image: require('@/assets/images/executives/opoku.jpeg'),
    imagePosition: 'top',
  },
];
