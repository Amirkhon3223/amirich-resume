import { SiteConfig } from '../config/site.config';
import type { ResumeEntryInterface } from '../interfaces/resume/resume.interfaces';
import { WorkLinks } from './projects.data';

const { company, contacts } = SiteConfig;

const NASA_WINNERS_PAGE =
  'https://science.nasa.gov/directorates/smd/2023-nasa-international-space-apps-challenge-announces-10-global-winners/';
const NASA_TEAM_ANCHOR = '#hds-sidebar-nav-10:~:text=Oogway%20Comics%20used%20NASA%20data';

export const ResumeEntries: readonly ResumeEntryInterface[] = [
  {
    label: 'Award',
    shape: 'planet',
    headline: [{ text: 'NASA Space Apps Challenge 2023, Global Winner' }],
    details: [
      { text: 'Art & Technology Award with team ' },
      { text: 'Oogway Comics', href: WorkLinks.oogwayComics },
      { text: ', one of 10 winners out of 5,556 projects.' },
    ],
    proof: { text: 'See our team on nasa.gov', href: `${NASA_WINNERS_PAGE}${NASA_TEAM_ANCHOR}` },
  },
  {
    label: 'Experience',
    shape: 'seven',
    headline: [{ text: 'Seven years of building web applications' }],
    details: [
      { text: 'CRM and ERP systems, booking flows, high-load platforms, admin panels for food delivery, CRM for pharmacies and restaurants.' },
    ],
  },
  {
    label: 'Company',
    shape: 'letter',
    headline: [{ text: 'Owner of ' }, { text: company.label, href: company.href }],
    details: [
      { text: 'A product company. Our ' },
      { text: 'LexFlow', href: WorkLinks.lexFlow },
      { text: ' helps solo attorneys run their practice.' },
    ],
  },
  {
    label: 'Clients',
    shape: 'window',
    headline: [{ text: 'New York, Pennsylvania and Toronto' }],
    details: [
      { text: 'Central Park City Tours', href: WorkLinks.centralParkTours },
      { text: ', ' },
      { text: 'NYIEB', href: WorkLinks.nyieb },
      { text: ', ' },
      { text: 'Meridian Moving', href: WorkLinks.meridian },
      { text: ' and more in the ' },
      { text: 'portfolio', route: '/portfolio' },
      { text: '.' },
    ],
  },
  {
    label: 'Skills',
    shape: 'code',
    headline: [{ text: 'Angular, React, TypeScript, Go' }],
    details: [{ text: 'RxJS, NgRx, Redux, Tailwind, Node.js, Python, REST, GraphQL, Docker, CI/CD.' }],
  },
  {
    label: 'Languages',
    shape: 'bubble',
    headline: [{ text: 'English, Russian, Tajik' }],
  },
  {
    label: 'Open to',
    shape: 'check',
    headline: [{ text: 'Remote, full-time or contract work' }],
  },
  {
    label: 'Contact',
    shape: 'at',
    headline: Object.values(contacts).flatMap((contact, index) => [
      ...(index ? [{ text: ', ' }] : []),
      { text: contact.label, href: contact.href },
    ]),
  },
];
