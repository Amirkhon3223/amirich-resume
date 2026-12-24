import type { NavLinkInterface, SocialLinkInterface } from '../interfaces/shared/link.interfaces';

const telegram: SocialLinkInterface = {
  label: 'Telegram',
  href: 'https://t.me/Amirichinvoker',
  icon: 'telegram',
};

export const SiteConfig = {
  name: 'Amirich Isomadinov',
  fullName: 'Amirkhon Isomadinov',
  localNames: ['Амирхон Исомадинов', 'Амирхони Исомадинов'],
  role: 'Software engineer',
  location: 'New York, USA',
  company: { label: 'Amirich company', href: 'https://amirich.org' } satisfies NavLinkInterface,
  telegram,
  socials: [
    telegram,
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/amirkhon-isomadinov/',
      icon: 'linkedin',
    },
    { label: 'GitHub', href: 'https://github.com/Amirkhon3223', icon: 'github' },
    {
      label: 'Instagram',
      href: 'https://www.instagram.com/amirkhon.isomadinov/',
      icon: 'instagram',
    },
  ] satisfies readonly SocialLinkInterface[],
  navigation: [
    { label: 'Work', href: '#work' },
    { label: 'Services', href: '#services' },
    { label: 'About', href: '#about' },
  ] satisfies readonly NavLinkInterface[],
} as const;
