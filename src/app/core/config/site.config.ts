import type { LinkInterface } from '../interfaces/shared/link.interfaces';

export const SiteConfig = {
  origin: 'https://amirkhon.dev',
  fullName: 'Amirkhon Isomadinov',
  updatedAt: '2026-12-24',
  role: 'Software engineer in New York',
  availability: 'remote, full-time or contract work',
  company: { label: 'Amirich LLC', href: 'https://amirich.org' } satisfies LinkInterface,
  contacts: {
    telegram: { label: 'Telegram', href: 'https://t.me/Amirichinvoker' },
    linkedIn: { label: 'LinkedIn', href: 'https://www.linkedin.com/in/amirkhon-isomadinov/' },
    gitHub: { label: 'GitHub', href: 'https://github.com/Amirkhon3223' },
    instagram: { label: 'Instagram', href: 'https://www.instagram.com/amirkhon.isomadinov/' },
  } satisfies Record<string, LinkInterface>,
} as const;
