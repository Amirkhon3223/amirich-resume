import { SiteConfig } from '../config/site.config';
import type { ResumeEntryInterface } from '../interfaces/resume/resume.interfaces';
import type { SceneCueType } from '../interfaces/scene/scene.type';
import { WorkLinks } from './projects.data';

const { company, contacts } = SiteConfig;

const NASA_WINNERS_PAGE =
  'https://science.nasa.gov/directorates/smd/2023-nasa-international-space-apps-challenge-announces-10-global-winners/';
const NASA_TEAM_ANCHOR = '#hds-sidebar-nav-10:~:text=Oogway%20Comics%20used%20NASA%20data';

const ContactCues: readonly (readonly [contact: keyof typeof contacts, cue: SceneCueType])[] = [
  ['telegram', 'plane'],
  ['linkedIn', 'network'],
  ['gitHub', 'contributions'],
  ['instagram', 'camera'],
];

export const ResumeEntries: readonly ResumeEntryInterface[] = [
  {
    label: 'Award',
    cue: 'rocket',
    headline: [{ text: 'NASA Space Apps Challenge 2023, Global Winner' }],
    details: [
      { text: 'Art & Technology Award with team ' },
      { text: 'Oogway Comics', href: WorkLinks.oogwayComics },
      { text: ', one of 10 winners out of 5,556 projects.' },
    ],
    action: { text: 'See our team on nasa.gov', href: `${NASA_WINNERS_PAGE}${NASA_TEAM_ANCHOR}` },
  },
  {
    label: 'Experience',
    cue: 'screens',
    headline: [{ text: 'Seven years of building web applications' }],
    details: [
      { text: 'CRM and ERP systems, booking flows, high-load platforms, admin panels for food delivery, CRM for pharmacies and restaurants.' },
    ],
  },
  {
    label: 'Company',
    cue: 'emblem',
    headline: [{ text: 'Owner of ' }, { text: company.label, href: company.href }],
    details: [
      { text: 'A product company. Our ' },
      { text: 'LexFlow', href: WorkLinks.lexFlow },
      { text: ' helps solo attorneys run their practice.' },
    ],
  },
  {
    label: 'Clients',
    cue: 'city',
    headline: [{ text: 'New York, Pennsylvania and Toronto' }],
    details: [
      { text: 'Central Park City Tours', href: WorkLinks.centralParkTours, cue: 'city:carriage' },
      { text: ', ' },
      { text: 'NYIEB', href: WorkLinks.nyieb, cue: 'city:school' },
      { text: ', ' },
      { text: 'Meridian Moving', href: WorkLinks.meridian, cue: 'city:movers' },
      { text: '.' },
    ],
  },
  {
    label: 'Portfolio',
    cue: 'works',
    headline: [{ text: 'Seven websites, on a computer and on a phone' }],
    action: { text: 'Open the portfolio', route: '/portfolio' },
  },
  {
    label: 'Skills',
    cue: 'tools',
    headline: [{ text: 'Angular, React, TypeScript, Go' }],
    details: [{ text: 'RxJS, NgRx, Redux, Tailwind, Node.js, Python, REST, GraphQL, Docker, CI/CD.' }],
  },
  {
    label: 'Languages',
    cue: 'greetings',
    headline: [{ text: 'English, Russian, Tajik' }],
  },
  {
    label: 'Open to',
    cue: 'desk',
    headline: [{ text: 'Remote, full-time or contract work' }],
  },
  {
    label: 'Contact',
    cue: 'plane',
    headline: ContactCues.flatMap(([name, cue], index) => [
      ...(index ? [{ text: ', ' }] : []),
      { text: contacts[name].label, href: contacts[name].href, cue },
    ]),
  },
];
