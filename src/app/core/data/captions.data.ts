import type { CaptionInterface } from '../interfaces/room/caption.interfaces';
import { Works } from './projects.data';

export const Captions: readonly CaptionInterface[] = [
  { title: 'Available for work', text: 'Remote, full-time or contract. English, Russian, Tajik' },
  ...Works.map(({ title, description, href, stack }) => ({
    title,
    text: description,
    href,
    note: stack,
  })),
  { title: 'More work', text: 'Earlier sites, panels and side projects' },
  { title: 'About me', text: 'Seven years in software development' },
];
