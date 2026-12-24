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
