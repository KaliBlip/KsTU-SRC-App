export interface SrcExecutive {
  name: string;
  role: string;
  image: number;
}

export const SRC_EXECUTIVES: SrcExecutive[] = [
  {
    name: 'H.E. NANA ADU ASARE',
    role: 'S.R.C PRESIDENT',
    image: require('@/assets/images/executives/nana.jpeg'),
  },
  {
    name: 'RT. HON. EMPRESS SHADDAI MOLSON GATTOR',
    role: 'First female Speaker of Parliament of KsTU',
    image: require('@/assets/images/executives/empress.jpeg'),
  },
  {
    name: 'H.E. OHENE GYAMERAH EUGENE',
    role: 'S.R.C VICE PRESIDENT',
    image: require('@/assets/images/executives/ohene.jpeg'),
  },
  {
    name: 'HIS LORDSHIP OPOKU ACHEAMPONG NANA',
    role: 'S.R.C CHIEF JUSTICE',
    image: require('@/assets/images/executives/opoku.jpeg'),
  },
];
