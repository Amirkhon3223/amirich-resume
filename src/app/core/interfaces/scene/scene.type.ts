export type SceneActType =
  | 'portrait'
  | 'planet'
  | 'screens'
  | 'emblem'
  | 'city'
  | 'tools'
  | 'greetings'
  | 'door'
  | 'plane';

export type PointType = readonly [x: number, y: number, z?: number];

export type ColorType = readonly [red: number, green: number, blue: number];

export type UniformType = number | readonly number[];
