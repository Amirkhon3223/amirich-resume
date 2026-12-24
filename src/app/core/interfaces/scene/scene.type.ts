export type SceneActType =
  | 'portrait'
  | 'planet'
  | 'door'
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

export type SceneCueType = SceneActType | `city:${string}` | `works:${string}`;

export type CityType = 'newYork' | 'toronto';

export type StorefrontPropType = 'carriage' | 'trees' | 'truck';

export type PointType = readonly [x: number, y: number, z?: number];

export type ColorType = readonly [red: number, green: number, blue: number];

export type UniformType = number | readonly number[];
