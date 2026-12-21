import linkWinkImg from '../assets/images/mascots/link_wink.png';
import linkHappyImg from '../assets/images/mascots/link_happy.png';
import linkStarryImg from '../assets/images/mascots/link_starry.png';
import linkChillImg from '../assets/images/mascots/link_chill.png';

import trixWinkImg from '../assets/images/mascots/trix_wink.png';
import trixHappyImg from '../assets/images/mascots/trix_happy.png';
import trixStarryImg from '../assets/images/mascots/trix_starry.png';
import trixChillImg from '../assets/images/mascots/trix_chill.png';

import nodeFocusedImg from '../assets/images/mascots/node_focused.png';
import nodeHappyImg from '../assets/images/mascots/node_happy.png';
import nodeWinkImg from '../assets/images/mascots/node_wink.png';
import nodeChillImg from '../assets/images/mascots/node_chill.png';

export type MascotCharacter = 'Link' | 'Trix' | 'Node';

export type MascotId =
  | 'link_wink'
  | 'link_happy'
  | 'link_starry'
  | 'link_chill'
  | 'trix_wink'
  | 'trix_happy'
  | 'trix_starry'
  | 'trix_chill'
  | 'node_focused'
  | 'node_happy'
  | 'node_wink'
  | 'node_chill';

export interface MascotOption {
  id: MascotId;
  character: MascotCharacter;
  expressionLabel: string;
  fullLabel: string;
  imageUrl: string;
  accentColor: string;
  tintBg: string;
}

export const MASCOT_OPTIONS: MascotOption[] = [
  {
    id: 'link_happy',
    character: 'Link',
    expressionLabel: 'Animado',
    fullLabel: 'Link · Animado',
    imageUrl: linkHappyImg,
    accentColor: '#93d680',
    tintBg: 'bg-[#93d680]/20 dark:bg-[#93d680]/15'
  },
  {
    id: 'link_wink',
    character: 'Link',
    expressionLabel: 'Piscadela',
    fullLabel: 'Link · Piscadela',
    imageUrl: linkWinkImg,
    accentColor: '#00acdc',
    tintBg: 'bg-[#00acdc]/15 dark:bg-[#00acdc]/15'
  },
  {
    id: 'link_starry',
    character: 'Link',
    expressionLabel: 'Empolgado',
    fullLabel: 'Link · Empolgado',
    imageUrl: linkStarryImg,
    accentColor: '#93d680',
    tintBg: 'bg-[#93d680]/20 dark:bg-[#93d680]/15'
  },
  {
    id: 'link_chill',
    character: 'Link',
    expressionLabel: 'Confiante',
    fullLabel: 'Link · Confiante',
    imageUrl: linkChillImg,
    accentColor: '#00acdc',
    tintBg: 'bg-[#00acdc]/15 dark:bg-[#00acdc]/15'
  },
  {
    id: 'trix_happy',
    character: 'Trix',
    expressionLabel: 'Alegre',
    fullLabel: 'Trix · Alegre',
    imageUrl: trixHappyImg,
    accentColor: '#f37e76',
    tintBg: 'bg-[#f37e76]/20 dark:bg-[#f37e76]/15'
  },
  {
    id: 'trix_wink',
    character: 'Trix',
    expressionLabel: 'Piscadela',
    fullLabel: 'Trix · Piscadela',
    imageUrl: trixWinkImg,
    accentColor: '#ffc776',
    tintBg: 'bg-[#ffc776]/25 dark:bg-[#ffc776]/15'
  },
  {
    id: 'trix_starry',
    character: 'Trix',
    expressionLabel: 'Inspirada',
    fullLabel: 'Trix · Inspirada',
    imageUrl: trixStarryImg,
    accentColor: '#f37e76',
    tintBg: 'bg-[#f37e76]/20 dark:bg-[#f37e76]/15'
  },
  {
    id: 'trix_chill',
    character: 'Trix',
    expressionLabel: 'Confiante',
    fullLabel: 'Trix · Confiante',
    imageUrl: trixChillImg,
    accentColor: '#2640a7',
    tintBg: 'bg-[#31b1ff]/15 dark:bg-[#31b1ff]/15'
  },
  {
    id: 'node_happy',
    character: 'Node',
    expressionLabel: 'Animado',
    fullLabel: 'Node · Animado',
    imageUrl: nodeHappyImg,
    accentColor: '#50deff',
    tintBg: 'bg-[#50deff]/20 dark:bg-[#50deff]/15'
  },
  {
    id: 'node_wink',
    character: 'Node',
    expressionLabel: 'Descontraído',
    fullLabel: 'Node · Descontraído',
    imageUrl: nodeWinkImg,
    accentColor: '#721ee3',
    tintBg: 'bg-[#ce66ff]/20 dark:bg-[#ce66ff]/15'
  },
  {
    id: 'node_focused',
    character: 'Node',
    expressionLabel: 'Focado',
    fullLabel: 'Node · Focado',
    imageUrl: nodeFocusedImg,
    accentColor: '#50deff',
    tintBg: 'bg-[#50deff]/20 dark:bg-[#50deff]/15'
  },
  {
    id: 'node_chill',
    character: 'Node',
    expressionLabel: 'Tranquilo',
    fullLabel: 'Node · Tranquilo',
    imageUrl: nodeChillImg,
    accentColor: '#721ee3',
    tintBg: 'bg-[#ce66ff]/20 dark:bg-[#ce66ff]/15'
  }
];

export const DEFAULT_MASCOT_ID: MascotId = 'link_happy';

export function getMascotById(id?: string | null): MascotOption {
  const found = MASCOT_OPTIONS.find(m => m.id === id);
  return found || MASCOT_OPTIONS[0];
}
