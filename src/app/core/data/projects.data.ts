import type { WorkInterface } from '../interfaces/project/project.interfaces';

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
    stack: 'Web app, AI',
  },
  {
    title: 'Central Park City Tours',
    description: 'Carriage and bike tours with booking, Stripe payments and an admin panel',
    href: WorkLinks.centralParkTours,
    image: '/assets/images/work/central-park-tours',
    stack: 'React, Go, SQLite',
  },
  {
    title: 'NYIEB',
    description: 'English and business school near Penn Station, with online applications',
    href: WorkLinks.nyieb,
    image: '/assets/images/work/nyieb',
    stack: 'React, TypeScript, Node.js',
  },
  {
    title: 'Meridian Moving',
    description: 'Movers in the Toronto area. Ten languages, and quotes land in the CRM',
    href: WorkLinks.meridian,
    image: '/assets/images/work/meridian',
    stack: 'React, i18next',
  },
  {
    title: 'Nick of All Trades',
    description: 'Remodels, decks and roofs in York, Pennsylvania',
    href: 'https://nickofalltradesllc.com/',
    image: '/assets/images/work/nick',
    stack: 'React, Node.js, Docker',
  },
  {
    title: 'New York Bike Rentals',
    description: 'Bikes, e-bikes and scooters two blocks from Central Park',
    href: 'https://newyorkbikerentals.com/',
    image: '/assets/images/work/new-york-bike-rentals',
    stack: 'React, TypeScript, Zustand',
  },
  {
    title: 'DR Lab',
    description: 'A van that diagnoses and repairs cars in Brooklyn and Staten Island',
    href: 'https://drny.us/',
    image: '/assets/images/work/dr-lab',
    stack: 'React, TypeScript',
  },
  {
    title: 'HypeInNYC',
    description: 'Marketing agency website with its own CRM: contracts, invoices and bookings',
    href: 'https://hypeinnyc.com/',
    image: '/assets/images/work/hypeinnyc',
    stack: 'Angular, Go, PostgreSQL',
  },
  {
    title: 'Oogway Comics',
    description: 'Tajikistan’s first independent comic publishing house',
    href: WorkLinks.oogwayComics,
    image: '/assets/images/work/oogway-comics',
    stack: 'Tilda',
  },
  {
    title: 'Prime Drive Auto Body',
    description: 'Auto body repair and painting in Brooklyn',
    href: 'https://prime-drive.netlify.app/',
    image: '/assets/images/work/prime-drive',
    stack: 'React',
  },
  {
    title: 'NGO Art-Activism',
    description: 'Digital gallery of the Art-Activism project',
    href: 'https://tut-gallery.tilda.ws/',
    image: '/assets/images/work/art-activism',
    stack: 'Tilda',
  },
  {
    title: 'Ustuvor',
    description: 'Furniture workshop',
    href: 'https://ustuvor.netlify.app/',
    image: '/assets/images/work/ustuvor',
    stack: 'Angular',
  },
  {
    title: 'Oogway Comics, first version',
    description: 'Comicverse, a parallax page with nine comics',
    href: 'https://amirkhon3223.github.io/oogway_comics/',
    image: '/assets/images/work/oogway-comics-first',
    stack: 'HTML, CSS, GSAP',
  },
];
