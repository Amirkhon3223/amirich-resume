import type { SkillIcons } from '../../data/skill-icons.data';

export type SceneActType =
  | 'portrait'
  | 'rocket'
  | 'works'
  | 'screens'
  | 'emblem'
  | 'city'
  | 'tools'
  | 'greetings'
  | 'desk'
  | 'plane'
  | 'network'
  | 'contributions'
  | 'camera';

export type SkillGlyphType =
  | keyof typeof SkillIcons
  | 'accounts'
  | 'agile'
  | 'components'
  | 'iiko'
  | 'leadership'
  | 'pipeline'
  | 'relations'
  | 'responsive'
  | 'rest'
  | 'review'
  | 'rkeeper'
  | 'roles'
  | 'sockets'
  | 'tests';

export type LanguageType = 'english' | 'russian' | 'tajik';

export type SceneCueType =
  | SceneActType
  | `city:${string}`
  | `works:${string}`
  | `tools:${SkillGlyphType}`
  | `greetings:${LanguageType}`;

export type CityType = 'newYork' | 'toronto';

export type InteriorType = 'classroom' | 'storage';

export type PointType = readonly [x: number, y: number, z?: number];

export type ColorType = readonly [red: number, green: number, blue: number];

export type UniformType = number | readonly number[];
