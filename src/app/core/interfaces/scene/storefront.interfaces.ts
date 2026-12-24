import type { CityType, InteriorType } from './scene.type';

export interface StorefrontInterface {
  readonly city: CityType;
  readonly cell: readonly [column: number, row: number];
  readonly sign: readonly [string, string];
  readonly awning: string;
  readonly colors: {
    readonly wall: string;
    readonly sign: string;
    readonly text: string;
    readonly awning: string;
    readonly stripe: string;
  };
  readonly interior: InteriorType;
  readonly view: {
    readonly aim: readonly [x: number, height: number, away: number];
    readonly range: number;
    readonly yaw: number;
  };
}
