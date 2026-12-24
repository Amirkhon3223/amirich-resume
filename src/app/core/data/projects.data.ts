import type {
  FeaturedProjectInterface,
  ProjectInterface,
} from '../interfaces/project/project.interfaces';

const WORK_IMAGES = '/assets/images/work';

export const FeaturedProjects: readonly FeaturedProjectInterface[] = [
  {
    title: 'LexFlow',
    description: 'Legal practice management system with an AI assistant',
    href: 'https://lex-flow.com/',
    layout: 'wide',
    stack: ['Web application', 'AI'],
    desktopImage: `${WORK_IMAGES}/lexflow`,
  },
  {
    title: 'Central Park City Tours',
    description: 'Carriage and bike tour booking with online payments and an admin panel',
    href: 'https://centralparkcitytours.com/',
    layout: 'desktop',
    stack: ['React', 'Go', 'SQLite', 'Stripe'],
    desktopImage: `${WORK_IMAGES}/central-park-tours`,
    phoneImage: `${WORK_IMAGES}/central-park-tours`,
  },
  {
    title: 'New York Bike Rentals',
    description: 'Bike, e-bike and scooter rental site with online booking',
    href: 'https://newyorkbikerentals.com/',
    layout: 'phone',
    stack: ['React', 'TypeScript', 'Zustand'],
    phoneImage: `${WORK_IMAGES}/new-york-bike-rentals`,
  },
  {
    title: 'Meridian Moving',
    description: 'Moving company site that sends quote requests straight to the CRM',
    href: 'https://meridianmoving.ca/',
    layout: 'phone',
    stack: ['React', 'i18next', 'CRM'],
    phoneImage: `${WORK_IMAGES}/meridian`,
  },
  {
    title: 'New York Institute of English and Business',
    description: 'School site with programs, admissions and online applications',
    href: 'https://nyieb.edu/',
    layout: 'desktop',
    stack: ['React', 'TypeScript', 'Node.js'],
    desktopImage: `${WORK_IMAGES}/nyieb`,
    phoneImage: `${WORK_IMAGES}/nyieb`,
  },
  {
    title: 'Nick of All Trades',
    description: 'Contractor site with services, portfolio and estimate requests',
    href: 'https://nickofalltradesllc.com/',
    layout: 'desktop',
    stack: ['React', 'Node.js', 'Docker'],
    desktopImage: `${WORK_IMAGES}/nick`,
    phoneImage: `${WORK_IMAGES}/nick`,
  },
  {
    title: 'DR Lab',
    description: 'Mobile auto diagnostics and repair in Brooklyn and Staten Island',
    href: 'https://drny.us/',
    layout: 'phone',
    stack: ['React', 'TypeScript'],
    phoneImage: `${WORK_IMAGES}/dr-lab`,
  },
];

export const MoreProjects: readonly ProjectInterface[] = [
  {
    title: 'HypeInNYC',
    description: 'Public site, CRM and Go API',
    href: 'https://hypeinnyc.com/',
  },
  {
    title: 'Oogway Comics',
    description: 'Tajikistan’s first independent comic publishing house',
    href: 'https://oogwaycomics.com/',
  },
  {
    title: 'Prime Drive Auto Body',
    description: 'Auto body repair and painting service',
    href: 'https://prime-drive.netlify.app/',
  },
  {
    title: 'IkiTaxi',
    description: 'Taxi and logistics services',
    href: 'https://iki.taxi/',
  },
  {
    title: 'Brooklyn Cosmetology',
    description: 'Cosmetology services landing page',
    href: 'https://brooklyn-casmetolog.netlify.app/',
  },
  {
    title: 'NGO Art-Activism',
    description: 'Digital gallery of the Art-Activism project',
    href: 'https://tut-gallery.tilda.ws/',
  },
  {
    title: 'Ustuvor',
    description: 'Furniture workshop',
    href: 'https://ustuvor.netlify.app/',
  },
  {
    title: 'Job portal',
    description: 'Vacancies site',
    href: 'https://job.karimov.group/',
  },
  {
    title: 'Job admin panel',
    description: 'Admin panel for the job portal',
    href: 'https://github.com/Amirkhon3223/jobAdmin',
  },
  {
    title: 'Oogway Comics, first version',
    description: 'Creative studio, comics publishing',
    href: 'https://amirkhon3223.github.io/oogway_comics/',
  },
];

const wallImage = (name: string): string => `${WORK_IMAGES}/${name}-640.webp`;

export const HeroWall: readonly (readonly string[])[] = [
  ['nick', 'central-park-tours', 'lexflow', 'nyieb'].map(wallImage),
  ['meridian', 'dr-lab', 'oogway', 'central-park-tours'].map(wallImage),
];
