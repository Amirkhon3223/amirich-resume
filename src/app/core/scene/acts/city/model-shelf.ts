import type { Mesh } from '../../gl/mesh';
import { createSolid } from '../../gl/solid';
import type { SolidPartInterface } from '../../gl/solid';
import {
  benchParts,
  bridgeParts,
  carParts,
  carriageParts,
  carriageWheelParts,
  crateParts,
  horseParts,
  lampParts,
  moverParts,
  studentParts,
  truckParts,
} from './models';

export const LAMP_HEIGHT = 3.3;

const recipes = {
  bench: benchParts,
  bridge: bridgeParts,
  car: () => carParts([0.1, 0.13, 0.18], false),
  carriage: carriageParts,
  carriageWheel: carriageWheelParts,
  crate: crateParts,
  horse: horseParts,
  lamp: () => lampParts(LAMP_HEIGHT),
  mover: moverParts,
  student: () => studentParts([0.62, 0.3, 0.12]),
  teacher: () => studentParts([0.16, 0.24, 0.42]),
  taxi: () => carParts([0.96, 0.6, 0.03], true),
  truck: truckParts,
} satisfies Readonly<Record<string, () => readonly SolidPartInterface[]>>;

export type ModelNameType = keyof typeof recipes;

export class ModelShelf {
  private readonly meshes = new Map<ModelNameType, Mesh>();

  constructor(private readonly gl: WebGL2RenderingContext) {}

  public take(name: ModelNameType): Mesh {
    const mesh = this.meshes.get(name) ?? createSolid(this.gl, recipes[name]());
    this.meshes.set(name, mesh);
    return mesh;
  }

  public prepareNext(): void {
    const next = (Object.keys(recipes) as ModelNameType[]).find((name) => !this.meshes.has(name));

    if (next) {
      this.take(next);
    }
  }
}
