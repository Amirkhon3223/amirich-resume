import type { ResumeDepthType } from './resume.type';

export interface ResumePhraseInterface {
  readonly text: string;
  readonly from: ResumeDepthType;
  readonly href?: string;
  readonly route?: string;
  readonly isKey?: boolean;
}

export interface ResumeTopicInterface {
  readonly name: string;
  readonly phrases: readonly ResumePhraseInterface[];
}

export interface ResumeDepthInterface {
  readonly depth: ResumeDepthType;
  readonly label: string;
}
