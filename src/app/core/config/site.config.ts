import type { LinkInterface } from '../interfaces/shared/link.interfaces';

export const SiteConfig = {
  name: 'Amirich Isomadinov',
  fullName: 'Amirkhon Isomadinov',
  company: { label: 'Amirich LLC', href: 'https://amirich.org' } satisfies LinkInterface,
  contacts: [
    { label: 'Telegram', href: 'https://t.me/Amirichinvoker' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/amirkhon-isomadinov/' },
    { label: 'GitHub', href: 'https://github.com/Amirkhon3223' },
    { label: 'Instagram', href: 'https://www.instagram.com/amirkhon.isomadinov/' },
  ] satisfies readonly LinkInterface[],
} as const;
