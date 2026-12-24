import type { ColorType, UniformType } from './scene.type';

export interface ScenePointerInterface {
  readonly x: number;
  readonly y: number;
}

export interface SceneLayoutInterface {
  readonly width: number;
  readonly height: number;
  readonly pixelRatio: number;
  readonly portrait: DOMRectReadOnly;
}

export interface SceneFrameInterface {
  readonly seconds: number;
  readonly time: number;
  readonly age: number;
  readonly presence: number;
  readonly isStill: boolean;
  readonly pointer: ScenePointerInterface;
  readonly turn: ScenePointerInterface;
  readonly layout: SceneLayoutInterface;
  readonly uniforms: Readonly<Record<string, UniformType>>;
}

export interface SceneActInterface {
  draw(frame: SceneFrameInterface): void;
}

export interface MeshAttributeInterface {
  readonly size: number;
  readonly data: Float32Array;
  readonly isPerInstance?: boolean;
}

export interface GlyphInterface {
  readonly color: ColorType;
  readonly paint: (context: CanvasRenderingContext2D) => void;
}
