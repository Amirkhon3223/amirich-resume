import type { SkillGroupInterface, SkillInterface } from '../interfaces/resume/resume.interfaces';

export const TopSkills: readonly SkillInterface[] = [
  { name: 'Go', glyph: 'go' },
  { name: 'TypeScript', glyph: 'typescript' },
  { name: 'Angular', glyph: 'angular' },
  { name: 'React', glyph: 'react' },
  { name: 'technical leadership', glyph: 'leadership' },
];

export const SkillGroups: readonly SkillGroupInterface[] = [
  {
    label: 'Backend',
    skills: [
      { name: 'Node.js', glyph: 'node' },
      { name: 'REST API', glyph: 'rest' },
      { name: 'GraphQL', glyph: 'graphql' },
      { name: 'WebSockets', glyph: 'sockets' },
      { name: 'RBAC', glyph: 'roles' },
      { name: 'auth', glyph: 'accounts' },
    ],
  },
  {
    label: 'Frontend',
    skills: [
      { name: 'JavaScript', glyph: 'javascript' },
      { name: 'RxJS', glyph: 'rxjs' },
      { name: 'component libraries', glyph: 'components' },
      { name: 'responsive layout', glyph: 'responsive' },
    ],
  },
  {
    label: 'Data and cloud',
    skills: [
      { name: 'data modeling', glyph: 'relations' },
      { name: 'PostgreSQL', glyph: 'postgres' },
      { name: 'MongoDB', glyph: 'mongo' },
      { name: 'AWS', glyph: 'aws' },
      { name: 'Docker', glyph: 'docker' },
      { name: 'CI/CD', glyph: 'pipeline' },
      { name: 'GitHub Actions', glyph: 'actions' },
    ],
  },
  {
    label: 'Integrations',
    skills: [
      { name: 'Stripe', glyph: 'stripe' },
      { name: 'iiko POS', glyph: 'iiko' },
      { name: 'r_keeper', glyph: 'rkeeper' },
      { name: 'Google Maps API', glyph: 'maps' },
    ],
  },
  {
    label: 'Practices',
    skills: [
      { name: 'Claude Code', glyph: 'claude' },
      { name: 'unit tests', glyph: 'tests' },
      { name: 'code review', glyph: 'review' },
      { name: 'Agile', glyph: 'agile' },
    ],
  },
];
