import { SiteConfig } from '../config/site.config';
import type {
  ExpertiseInterface,
  FactInterface,
} from '../interfaces/expertise/expertise.interfaces';

export const Expertise: readonly ExpertiseInterface[] = [
  {
    name: 'Web applications',
    description: 'Custom apps with a scalable architecture for CRM, ERP and high-load platforms',
    skills: ['Angular', 'React', 'Vue', 'TypeScript', 'JavaScript', 'RxJS', 'NgRx', 'NGXS', 'Redux', 'Zustand'],
  },
  {
    name: 'Responsive interfaces',
    description: 'Precise layouts that work on every device and screen size',
    skills: ['HTML', 'CSS', 'SCSS', 'Tailwind', 'Bootstrap'],
  },
  {
    name: 'APIs and integrations',
    description: 'REST, GraphQL and third-party services, with a backend when the product needs one',
    skills: ['Go', 'Node.js', 'Python'],
  },
  {
    name: 'Performance and delivery',
    description: 'Fast load times, lazy loading, efficient state management and automated releases',
    skills: ['Docker', 'CI/CD', 'Git'],
  },
];

export const Facts: readonly FactInterface[] = [
  { label: 'Full name', value: SiteConfig.fullName },
  {
    label: 'Company',
    value: `Owner of ${SiteConfig.company.label}`,
    href: SiteConfig.company.href,
  },
  { label: 'Experience', value: '7+ years in software development' },
  { label: 'Based in', value: SiteConfig.location },
  { label: 'Languages', value: 'English, Russian, Tajik' },
  { label: 'Open to', value: 'Remote, full-time, contract' },
];
