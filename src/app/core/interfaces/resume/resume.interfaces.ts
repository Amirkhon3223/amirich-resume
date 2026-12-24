import type { SceneActType } from '../scene/scene.type';

export interface ResumePartInterface {
  readonly text: string;
  readonly href?: string;
  readonly route?: string;
}

export interface ResumeEntryInterface {
  readonly label: string;
  readonly act: SceneActType;
  readonly headline: readonly ResumePartInterface[];
  readonly details?: readonly ResumePartInterface[];
  readonly proof?: ResumePartInterface;
}
