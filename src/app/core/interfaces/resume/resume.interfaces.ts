import type { SceneCueType } from '../scene/scene.type';

export interface ResumePartInterface {
  readonly text: string;
  readonly href?: string;
  readonly route?: string;
  readonly cue?: SceneCueType;
}

export interface ResumeEntryInterface {
  readonly label: string;
  readonly cue: SceneCueType;
  readonly headline: readonly ResumePartInterface[];
  readonly details?: readonly ResumePartInterface[];
  readonly action?: ResumePartInterface;
}
