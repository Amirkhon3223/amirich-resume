import { Storefronts } from '../../../data/storefronts.data';
import type { CityType } from '../../../interfaces/scene/scene.type';
import type { StorefrontInterface } from '../../../interfaces/scene/storefront.interfaces';
import { randomValues } from '../../random-values';

export interface ShotInterface {
  readonly aim: readonly [x: number, y: number, z: number];
  readonly range: number;
  readonly focal: number;
  readonly yaw: number;
  readonly pitch: number;
}

export interface CityPlaceInterface {
  readonly city: CityType;
  readonly x: number;
  readonly front: number;
  readonly shot: ShotInterface;
  readonly storefront?: StorefrontInterface;
}

interface CityPlanInterface {
  readonly places: readonly number[];
  readonly sizes: readonly number[];
}

type SkylineType = (x: number, z: number, tall: number) => number;

export const BLOCK = 0.135;
export const FACADE = 0.1;
export const PARK = { halfWidth: 1, from: -7, to: -2 } as const;
export const SHORE = 0.98;
export const STREET = { metre: 0.0095, middle: 7.2, halfWidth: 4.2 } as const;

const GRID_REACH = 10;
const ISLAND_RADIUS = 1.32;

const hill = (x: number, z: number, sharpness: number): number => Math.exp(-(x ** 2 + z ** 2) * sharpness);

const skylines: Readonly<Record<CityType, SkylineType>> = {
  newYork: (x, z, tall) =>
    0.07 + tall * 0.12 + tall ** 2 * (hill(x, z - 0.08, 6) * 1.5 + hill(x + 0.1, z - 1.05, 14) * 0.85),
  toronto: (x, z, tall) =>
    0.035 + tall * 0.07 + tall ** 2 * (hill(x - 0.12, z - 0.62, 9) * 1.15 + hill(x + 0.62, z + 0.1, 16) * 0.5 + hill(x - 0.6, z + 0.35, 18) * 0.42),
};

const isOpenGround = (city: CityType, column: number, row: number): boolean =>
  city === 'newYork'
    ? Math.abs(column) <= PARK.halfWidth && row >= PARK.from && row <= PARK.to
    : (row + 0.5) * BLOCK > SHORE || (Math.abs(column) <= 1 && row === 6);

const placeOf = (storefront: StorefrontInterface): CityPlaceInterface => {
  const { city, cell, view } = storefront;
  const [x, front] = [cell[0] * BLOCK, cell[1] * BLOCK - FACADE / 2];
  const [aimX, aimY, away] = view.aim;

  return {
    city,
    x,
    front,
    storefront,
    shot: {
      aim: [x + aimX * STREET.metre, aimY * STREET.metre, front - away * STREET.metre],
      range: view.range * STREET.metre,
      focal: 3.1,
      yaw: Math.PI + view.yaw,
      pitch: 0.05,
    },
  };
};

const parkCenter = ((PARK.from + PARK.to) / 2) * BLOCK;

export const CityPlaces: Readonly<Record<string, CityPlaceInterface>> = {
  ...Object.fromEntries(Object.entries(Storefronts).map(([name, storefront]) => [name, placeOf(storefront)])),
  carriage: {
    city: 'newYork',
    x: 0,
    front: parkCenter,
    shot: { aim: [0, 0.05, parkCenter], range: 0.17, focal: 3.1, yaw: 0, pitch: 0.12 },
  },
};

export const planCity = (city: CityType): CityPlanInterface => {
  const side = GRID_REACH * 2 + 1;
  const random = randomValues(side * side * 4);
  const shops = Object.values(Storefronts).filter((storefront) => storefront.city === city);
  const places: number[] = [];
  const sizes: number[] = [];

  for (let index = 0; index < side * side; index++) {
    const [column, row] = [(index % side) - GRID_REACH, Math.floor(index / side) - GRID_REACH];
    const [x, z] = [column * BLOCK, row * BLOCK];
    const [tall, wide, deep, seed] = random.subarray(index * 4, index * 4 + 4);

    if (isOpenGround(city, column, row) || Math.hypot(x, z) > ISLAND_RADIUS) {
      continue;
    }

    if (shops.some(({ cell }) => cell[0] === column && cell[1] === row)) {
      places.push(x, z, FACADE, seed);
      sizes.push(FACADE / 2 - 0.0002, FACADE / 2 - 0.0002);
      continue;
    }

    const height = skylines[city](x, z, tall);
    const size = [0.034 + wide * 0.016, 0.034 + deep * 0.016];
    places.push(x, z, height, seed);
    sizes.push(...size);

    if (height > 0.5) {
      places.push(x, z, height * 1.16, seed, x, z, height * 1.42, seed);
      sizes.push(size[0] * 0.6, size[1] * 0.6, 0.004, 0.004);
    }
  }

  return { places, sizes };
};
