import type { ImageContentPosition } from 'expo-image';

export interface SrcExecutive {
  name: string;
  role: string;
  image: number;
  imagePosition?: ImageContentPosition;
}

export const SRC_EXECUTIVES: SrcExecutive[] = [
  {
    name: 'H.E. NANA ADU ASARE',
    role: 'S.R.C PRESIDENT',
    image: require('@/assets/images/executives/nana.jpeg'),
    imagePosition: 'top',
  },
  {
    name: 'RT. HON. EMPRESS SHADDAI MOLSON GATTOR',
    role: 'First female Speaker of Parliament of KsTU',
    image: require('@/assets/images/executives/empress.jpeg'),
    imagePosition: 'center',
  },
  {
    name: 'H.E. OHENE GYAMERAH EUGENE',
    role: 'S.R.C VICE PRESIDENT',
    image: require('@/assets/images/executives/ohene.jpeg'),
    imagePosition: 'top',
  },
  {
    name: 'HIS LORDSHIP OPOKU ACHEAMPONG NANA',
    role: 'S.R.C CHIEF JUSTICE',
    image: require('@/assets/images/executives/opoku.jpeg'),
    imagePosition: 'top',
  },
];
