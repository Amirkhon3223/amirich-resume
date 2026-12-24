import type { CityType, StorefrontPropType } from './scene.type';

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
  readonly prop: StorefrontPropType;
}
