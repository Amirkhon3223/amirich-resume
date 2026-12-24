import { SiteConfig } from '../config/site.config';
import type { StructuredNodeType } from '../interfaces/shared/page-meta.interfaces';
import { Works } from './projects.data';
import { SkillGroups, TopSkills } from './skills.data';

const { availability, company, contacts, fullName, origin, role, updatedAt } = SiteConfig;

const addressOf = (path: string): string => `${origin}${path}`;
const refer = (id: string): StructuredNodeType => ({ '@id': id });

const PERSON = addressOf('/#person');
const COMPANY = addressOf('/#company');
const WEBSITE = addressOf('/#website');
const PORTFOLIO = addressOf('/portfolio');

const skills = [...TopSkills, ...SkillGroups.flatMap((group) => group.skills)].map(({ name }) => name);

const person: StructuredNodeType = {
  '@type': 'Person',
  '@id': PERSON,
  name: fullName,
  alternateName: ['Amirich Isomadinov', 'Amirich', 'Амирхон Исомадинов', 'Амирхони Исомадинов'],
  description: `${role}, open to offers for ${availability}`,
  url: addressOf('/'),
  image: addressOf('/assets/images/portrait.webp'),
  jobTitle: 'Software engineer',
  hasOccupation: {
    '@type': 'Occupation',
    name: 'Software engineer',
    occupationLocation: { '@type': 'City', name: 'New York' },
    skills: skills.join(', '),
  },
  seeks: {
    '@type': 'Demand',
    name: 'Software engineering job offers',
    description: `Open to offers for ${availability}`,
  },
  worksFor: refer(COMPANY),
  award: 'NASA Space Apps Challenge 2023 Global Winner, Art & Technology Award',
  knowsAbout: skills,
  knowsLanguage: ['en', 'ru', 'tg'],
  address: { '@type': 'PostalAddress', addressLocality: 'New York', addressRegion: 'NY', addressCountry: 'US' },
  sameAs: Object.values(contacts).map(({ href }) => href),
};

const organization: StructuredNodeType = {
  '@type': 'Organization',
  '@id': COMPANY,
  name: company.label,
  url: company.href,
};

const website: StructuredNodeType = {
  '@type': 'WebSite',
  '@id': WEBSITE,
  name: 'Amirich Isomadinov',
  alternateName: [fullName, 'amirkhon.dev'],
  url: addressOf('/'),
  inLanguage: 'en',
  publisher: refer(PERSON),
};

export const ResumeGraph: readonly StructuredNodeType[] = [
  {
    '@type': 'ProfilePage',
    '@id': addressOf('/#profile'),
    url: addressOf('/'),
    name: `Resume of ${fullName}`,
    dateModified: updatedAt,
    isPartOf: refer(WEBSITE),
    mainEntity: refer(PERSON),
  },
  person,
  organization,
  website,
];

export const PortfolioGraph: readonly StructuredNodeType[] = [
  {
    '@type': 'CollectionPage',
    '@id': PORTFOLIO,
    url: PORTFOLIO,
    name: `Portfolio of ${fullName}`,
    dateModified: updatedAt,
    isPartOf: refer(WEBSITE),
    about: refer(PERSON),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: Works.length,
      itemListElement: Works.map(({ title, description, href, image }, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'WebSite',
          name: title,
          description,
          url: href,
          image: addressOf(`${image}-desktop.webp`),
          contributor: refer(PERSON),
        },
      })),
    },
  },
  {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Resume', item: addressOf('/') },
      { '@type': 'ListItem', position: 2, name: 'Portfolio', item: PORTFOLIO },
    ],
  },
  person,
  organization,
  website,
];
