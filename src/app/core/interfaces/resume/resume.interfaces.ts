import type { SceneCueType, SkillGlyphType } from '../scene/scene.type';

export interface ResumePartInterface {
  readonly text: string;
  readonly href?: string;
  readonly route?: string;
  readonly cue?: SceneCueType;
}

export interface ResumeGroupInterface {
  readonly label: string;
  readonly parts: readonly ResumePartInterface[];
}

export interface SkillInterface {
  readonly name: string;
  readonly glyph: SkillGlyphType;
}

export interface SkillGroupInterface {
  readonly label: string;
  readonly skills: readonly SkillInterface[];
}

export interface ResumeEntryInterface {
  readonly label: string;
  readonly cue: SceneCueType;
  readonly headline: readonly ResumePartInterface[];
  readonly details?: readonly ResumePartInterface[];
  readonly groups?: readonly ResumeGroupInterface[];
  readonly action?: ResumePartInterface;
}
