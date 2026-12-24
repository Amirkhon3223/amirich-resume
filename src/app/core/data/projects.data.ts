import type { ProjectInterface, WorkInterface } from '../interfaces/project/project.interfaces';

export const WorkLinks = {
  lexFlow: 'https://lex-flow.com/',
  centralParkTours: 'https://centralparkcitytours.com/',
  nyieb: 'https://nyieb.edu/',
  meridian: 'https://meridianmoving.ca/',
  oogwayComics: 'https://oogwaycomics.com/',
} as const;

export const Works: readonly WorkInterface[] = [
  {
    title: 'LexFlow',
    description: 'Practice management for solo attorneys, a product of Amirich LLC',
    href: WorkLinks.lexFlow,
    image: '/assets/images/work/lexflow',
    tone: '#f6f6f9',
    stack: 'Web app, AI',
  },
  {
    title: 'Central Park City Tours',
    description: 'Carriage and bike tours with booking, Stripe payments and an admin panel',
    href: WorkLinks.centralParkTours,
    image: '/assets/images/work/central-park-tours',
    tone: '#333028',
    stack: 'React, Go, SQLite',
  },
  {
    title: 'NYIEB',
    description: 'English and business school near Penn Station, with online applications',
    href: WorkLinks.nyieb,
    image: '/assets/images/work/nyieb',
    tone: '#8a8e8a',
    stack: 'React, TypeScript, Node.js',
  },
  {
    title: 'Meridian Moving',
    description: 'Movers in the Toronto area. Ten languages, and quotes land in the CRM',
    href: WorkLinks.meridian,
    image: '/assets/images/work/meridian',
    tone: '#9ea2b4',
    stack: 'React, i18next',
  },
  {
    title: 'Nick of All Trades',
    description: 'Remodels, decks and roofs in York, Pennsylvania',
    href: 'https://nickofalltradesllc.com/',
    image: '/assets/images/work/nick',
    tone: '#d3d0cb',
    stack: 'React, Node.js, Docker',
  },
  {
    title: 'New York Bike Rentals',
    description: 'Bikes, e-bikes and scooters two blocks from Central Park',
    href: 'https://newyorkbikerentals.com/',
    image: '/assets/images/work/new-york-bike-rentals',
    tone: '#959a94',
    stack: 'React, TypeScript, Zustand',
  },
  {
    title: 'DR Lab',
    description: 'A van that diagnoses and repairs cars in Brooklyn and Staten Island',
    href: 'https://drny.us/',
    image: '/assets/images/work/dr-lab',
    tone: '#e4e6ec',
    stack: 'React, TypeScript',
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
    href: WorkLinks.oogwayComics,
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
