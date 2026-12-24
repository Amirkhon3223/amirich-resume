import type { SceneActInterface, SceneFrameInterface } from '../../../interfaces/scene/scene.interfaces';
import type { CityType } from '../../../interfaces/scene/scene.type';
import { Mesh } from '../../gl/mesh';
import { Program } from '../../gl/program';
import { box, createSolid, lathe } from '../../gl/solid';
import { Texture } from '../../gl/texture';
import { Veil } from '../../gl/veil';
import { CityCamera } from './city-camera';
import { CityPlaces, FACADE, planCity } from './city-plan';
import type { CityPlaceInterface } from './city-plan';
import {
  BUILDING_FRAGMENT,
  BUILDING_VERTEX,
  GROUND_FRAGMENT,
  GROUND_VERTEX,
  SHOP_FRAGMENT,
  SHOP_VERTEX,
  TOWER_FRAGMENT,
  TOWER_VERTEX,
} from './city.shaders';
import { Foliage } from './foliage';
import { Halos } from './halos';
import { ModelPainter } from './model-painter';
import type { UniformsType } from './model-painter';
import { ModelShelf } from './model-shelf';
import { ParkScene } from './park.scene';
import { ATLAS_HEIGHT, AWNING_HEIGHT, FACADE_SIZE, paintStorefront } from './storefront.paint';
import { StreetLife } from './street-life';

interface CityModelInterface {
  readonly name: CityType;
  readonly buildings: Mesh;
  stand: number;
}

const REBUILD_SPEED = 3.4;
const PAINT_AFTER = 1.2;
const GROUND_FLOOR = 0.0345;
const AWNING = { reach: 0.017, drop: 0.006, valance: 0.0032, halfWidth: 0.0465 } as const;
const VALANCE_SHARE = 0.56;
const STREET_LAMP = [0.45, 0.8, -0.62] as const;
const PARK = 'carriage';
const PARK_ZOOM = { from: 0.86, to: 0.985 } as const;
const PARK_FADE = 3.2;
const STREET_ZOOM = 0.45;

const quad = (
  halfWidth: number,
  [topY, topZ]: readonly [number, number],
  [bottomY, bottomZ]: readonly [number, number],
  [from, to]: readonly [number, number],
  [topOpens, bottomOpens]: readonly [number, number] = [0, 0],
): { positions: number[]; places: number[] } => {
  const corner = (side: number, isTop: boolean): number[] =>
    isTop ? [side * halfWidth, topY, topZ, topOpens] : [side * halfWidth, bottomY, bottomZ, bottomOpens];
  const [top, bottom] = [from / ATLAS_HEIGHT, to / ATLAS_HEIGHT];

  return {
    positions: [corner(1, true), corner(1, false), corner(-1, true), corner(-1, true), corner(1, false), corner(-1, false)].flat(),
    places: [0, top, 0, bottom, 1, top, 1, top, 0, bottom, 1, bottom],
  };
};

const createShop = (gl: WebGL2RenderingContext): Mesh => {
  const fold = FACADE_SIZE + AWNING_HEIGHT * VALANCE_SHARE;
  const lip = GROUND_FLOOR - AWNING.drop;
  const quads = [
    quad(FACADE / 2, [FACADE, 0], [0, 0], [0, FACADE_SIZE]),
    quad(AWNING.halfWidth, [GROUND_FLOOR, -0.0002], [lip, -AWNING.reach], [FACADE_SIZE, fold], [0, 1]),
    quad(
      AWNING.halfWidth,
      [lip, -AWNING.reach],
      [lip - AWNING.valance, -AWNING.reach],
      [fold, FACADE_SIZE + AWNING_HEIGHT],
      [1, 1],
    ),
  ];

  return new Mesh(gl, gl.TRIANGLES, [
    { size: 4, data: new Float32Array(quads.flatMap(({ positions }) => positions)) },
    { size: 2, data: new Float32Array(quads.flatMap(({ places }) => places)) },
  ]);
};

const createTower = (gl: WebGL2RenderingContext): Mesh =>
  createSolid(gl, [
    { shape: lathe([[0.034, 0], [0.016, 0.1], [0.01, 0.4], [0.008, 0.72]], 20), color: [0.62, 0.66, 0.74], glow: 0.12 },
    { shape: lathe([[0.008, 0.72], [0.034, 0.755], [0.038, 0.775], [0.034, 0.8], [0.01, 0.815]], 28), color: [0.86, 0.6, 0.56], glow: 0.3 },
    { shape: lathe([[0.007, 0.815], [0.006, 0.96], [0.012, 0.965], [0.012, 0.98], [0.004, 0.985], [0.001, 1.24]], 16), color: [0.75, 0.8, 0.9], glow: 0.2 },
  ]);

const createBuildings = (gl: WebGL2RenderingContext, city: CityType): Mesh => {
  const { places, sizes } = planCity(city);

  return new Mesh(
    gl,
    gl.TRIANGLES,
    [
      { size: 3, data: new Float32Array(box.positions) },
      { size: 3, data: new Float32Array(box.normals) },
      { size: 4, isPerInstance: true, data: new Float32Array(places) },
      { size: 2, isPerInstance: true, data: new Float32Array(sizes) },
    ],
    new Uint16Array(box.indices),
  );
};

export class CityAct implements SceneActInterface {
  private readonly buildingProgram: Program;
  private readonly groundProgram: Program;
  private readonly shopProgram: Program;
  private readonly towerProgram: Program;
  private readonly ground: Mesh;
  private readonly shop: Mesh;
  private readonly tower: Mesh;
  private readonly cities: readonly CityModelInterface[];
  private readonly atlases = new Map<CityPlaceInterface, Texture>();
  private readonly camera = new CityCamera();
  private readonly veil: Veil;
  private readonly shelf: ModelShelf;
  private readonly park: ParkScene;
  private readonly street: StreetLife;

  private visited?: CityPlaceInterface;
  private visitedName = '';
  private parkShare = 0;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.buildingProgram = new Program(gl, BUILDING_VERTEX, BUILDING_FRAGMENT);
    this.groundProgram = new Program(gl, GROUND_VERTEX, GROUND_FRAGMENT);
    this.shopProgram = new Program(gl, SHOP_VERTEX, SHOP_FRAGMENT);
    this.towerProgram = new Program(gl, TOWER_VERTEX, TOWER_FRAGMENT);
    this.ground = new Mesh(gl, gl.TRIANGLE_STRIP, [Mesh.corners]);
    this.shop = createShop(gl);
    this.veil = new Veil(gl);
    this.tower = createTower(gl);
    this.cities = [
      { name: 'newYork', buildings: createBuildings(gl, 'newYork'), stand: 1 },
      { name: 'toronto', buildings: createBuildings(gl, 'toronto'), stand: 0 },
    ];
    this.shelf = new ModelShelf(gl);
    const kit = [new ModelPainter(gl), this.shelf, new Halos(gl), new Foliage(gl)] as const;
    this.park = new ParkScene(gl, ...kit);
    this.street = new StreetLife(gl, ...kit);
  }

  public draw(frame: SceneFrameInterface): void {
    const { detail = '', time, age, seconds, isStill } = frame;
    const goal = CityPlaces[detail];

    if (goal) {
      this.visited = goal;
      this.visitedName = detail;
    }

    this.prepare(goal, age);
    this.camera.follow(goal, time, seconds, isStill);
    this.rebuild(goal?.city ?? 'newYork', seconds, isStill);
    this.fadePark(detail === PARK, seconds, isStill);

    if (this.parkShare < 0.995) {
      this.drawCity(frame);
    }

    if (this.parkShare > 0.005) {
      this.park.draw(frame, this.parkShare);
    }

    this.veil.draw(frame, Math.min(this.camera.zoom * 3, 1));
  }

  private drawCity({ uniforms, turn, time }: SceneFrameInterface): void {
    const { gl, visited } = this;
    const { x = 0, front = 0 } = visited ?? {};
    const city: UniformsType = {
      ...uniforms,
      ...this.camera.uniforms(turn),
      uShop: [x, front],
      uToronto: this.cities[1].stand,
      uLamp: STREET_LAMP,
    };
    const drawLife = (isMirrored: boolean): void => {
      if (visited && this.camera.zoom > STREET_ZOOM) {
        this.street.draw(this.visitedName, visited, city, time, isMirrored);
      }
    };

    gl.enable(gl.DEPTH_TEST);
    this.drawShops(city, 1);
    drawLife(true);
    gl.disable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    this.groundProgram.use(city);
    this.ground.draw();

    gl.enable(gl.DEPTH_TEST);
    this.cities
      .filter(({ stand }) => stand > 0.01)
      .forEach(({ name, buildings, stand }) => {
        this.buildingProgram.use({ ...city, uStand: stand });
        buildings.draw();

        if (name === 'toronto') {
          this.towerProgram.use({ ...city, uStand: stand });
          this.tower.draw();
        }
      });
    this.drawShops(city, 0);
    drawLife(false);
    gl.disable(gl.DEPTH_TEST);
  }

  private fadePark(isParkCalled: boolean, seconds: number, isStill: boolean): void {
    const { from, to } = PARK_ZOOM;
    const goal = isParkCalled ? Math.min(Math.max((this.camera.zoom - from) / (to - from), 0), 1) : 0;
    this.parkShare = isStill ? goal : goal + (this.parkShare - goal) * Math.exp(-PARK_FADE * seconds);
  }

  private drawShops(city: UniformsType, uMirror: number): void {
    this.atlases.forEach((atlas, place) => {
      const uStand = this.cities.find(({ name }) => name === place.city)!.stand;

      if (uStand > 0.01) {
        const isVisited = place === this.visited;
        atlas.bind();
        this.shopProgram.use({
          ...city,
          uMirror,
          uStand,
          uShop: [place.x, place.front],
          uOpen: isVisited ? Math.max(this.camera.zoom * 6 - 5, 0.05) : 0.05,
        });
        this.shop.draw();
      }
    });
  }

  private rebuild(name: CityType, seconds: number, isStill: boolean): void {
    this.cities.forEach((city) => {
      const goal = city.name === name ? 1 : 0;
      city.stand = isStill ? goal : goal + (city.stand - goal) * Math.exp(-REBUILD_SPEED * seconds);
    });
  }

  private prepare(goal: CityPlaceInterface | undefined, age: number): void {
    const places = [goal, ...(age > PAINT_AFTER ? Object.values(CityPlaces) : [])];
    const next = places.find((place) => place?.storefront && !this.atlases.has(place));

    if (next?.storefront) {
      this.atlases.set(next, new Texture(this.gl, paintStorefront(next.storefront)));
    } else if (age > PAINT_AFTER) {
      this.shelf.prepareNext();
    }
  }
}
