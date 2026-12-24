import { SiteConfig } from '../config/site.config';
import type { ResumeTopicInterface } from '../interfaces/resume/resume.interfaces';
import { WorkLinks } from './projects.data';

const { company, contacts } = SiteConfig;

export const ResumeTopics: readonly ResumeTopicInterface[] = [
  {
    name: 'About me',
    phrases: [
      { from: 0, isKey: true, text: 'I’m Amirich Isomadinov, a software engineer in New York.' },
      { from: 0, text: 'For seven years I’ve built web applications' },
      { from: 1, text: 'such as CRM and ERP systems, booking flows and high-load platforms' },
      { from: 0, text: 'with Angular, React and Go.' },
    ],
  },
  {
    name: 'Company',
    phrases: [
      { from: 0, text: 'I own' },
      { from: 0, isKey: true, text: `${company.label},`, href: company.href },
      { from: 0, text: 'a product company.' },
      { from: 1, text: 'Our' },
      { from: 1, text: 'LexFlow', href: WorkLinks.lexFlow },
      { from: 1, text: 'helps solo attorneys run their practice.' },
      { from: 2, text: 'Next comes Atlas, an operations platform for matters, people, time and billing.' },
    ],
  },
  {
    name: 'NASA award',
    phrases: [
      { from: 0, text: 'In 2023 my team was a' },
      {
        from: 0,
        isKey: true,
        text: 'Global Winner of the NASA Space Apps Challenge',
        href: 'https://science.nasa.gov/directorates/smd/2023-nasa-international-space-apps-challenge-announces-10-global-winners',
      },
      { from: 1, text: 'in the Art and Technology category' },
      { from: 0, text: 'among 8,000 teams.' },
      { from: 1, text: 'We were' },
      { from: 1, text: 'Oogway Comics', href: WorkLinks.oogwayComics },
      { from: 1, text: 'from Tajikistan, and we used NASA data to invent a habitable planet and tell its story in a comic.' },
      { from: 2, text: 'It was the first win for Tajikistan in the twelve years of the contest, and NASA invited us to its headquarters and to Goddard Space Flight Center.' },
    ],
  },
  {
    name: 'Client work',
    phrases: [
      { from: 1, text: 'This year I’ve built' },
      { from: 1, isKey: true, text: 'sites for clients in New York, Pennsylvania and Toronto.', route: '/portfolio' },
      { from: 2, text: 'Central Park City Tours', href: WorkLinks.centralParkTours },
      { from: 2, text: 'takes bookings and Stripe payments and has its own admin panel.' },
      { from: 2, text: 'Meridian Moving', href: WorkLinks.meridian },
      { from: 2, text: 'speaks ten languages and sends quotes to the CRM.' },
      { from: 2, text: 'NYIEB,', href: WorkLinks.nyieb },
      { from: 2, text: 'a school near Penn Station, takes applications online. Before that came admin panels for food delivery, CRM for pharmacies and restaurants, and legal platforms.' },
    ],
  },
  {
    name: 'Skills',
    phrases: [
      { from: 1, text: 'My main tools are' },
      { from: 1, isKey: true, text: 'Angular, React and TypeScript' },
      { from: 1, text: 'with RxJS, NgRx, Redux and Tailwind.' },
      { from: 2, text: 'On the server I use' },
      { from: 2, isKey: true, text: 'Go, Node.js and Python,' },
      { from: 2, text: 'REST and GraphQL, and I ship with Docker and CI/CD.' },
    ],
  },
  {
    name: 'Contact',
    phrases: [
      { from: 0, text: 'I’m' },
      { from: 0, isKey: true, text: 'available for work,' },
      { from: 0, text: 'remote, full-time or contract.' },
      { from: 1, text: 'I speak English, Russian and Tajik.' },
      { from: 0, text: 'Write to me on' },
      { from: 0, text: contacts.telegram.label, href: contacts.telegram.href },
      { from: 0, text: 'or' },
      { from: 0, text: `${contacts.linkedIn.label}.`, href: contacts.linkedIn.href },
      { from: 1, text: 'My code is on' },
      { from: 1, text: `${contacts.gitHub.label},`, href: contacts.gitHub.href },
      { from: 1, text: 'and my photos are on' },
      { from: 1, text: `${contacts.instagram.label}.`, href: contacts.instagram.href },
    ],
  },
];
