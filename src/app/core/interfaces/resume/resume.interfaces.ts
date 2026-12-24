import type { SceneShapeType } from '../scene/scene.type';

export interface ResumePartInterface {
  readonly text: string;
  readonly href?: string;
  readonly route?: string;
}

export interface ResumeEntryInterface {
  readonly label: string;
  readonly shape: SceneShapeType;
  readonly headline: readonly ResumePartInterface[];
  readonly details?: readonly ResumePartInterface[];
  readonly proof?: ResumePartInterface;
}
