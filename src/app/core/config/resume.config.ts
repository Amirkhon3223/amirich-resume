import { ResumeTopics } from '../data/resume.data';
import type { ResumeDepthInterface } from '../interfaces/resume/resume.interfaces';
import type { ResumeDepthType } from '../interfaces/resume/resume.type';
import { readingTimeLabel } from '../utils/reading-time.util';

const textAtDepth = (depth: ResumeDepthType): string =>
  ResumeTopics.flatMap(({ phrases }) => phrases)
    .filter(({ from }) => from <= depth)
    .map(({ text }) => text)
    .join(' ');

const depths: readonly ResumeDepthType[] = [0, 1, 2];

export const ResumeDepths: readonly ResumeDepthInterface[] = depths.map((depth) => ({
  depth,
  label: readingTimeLabel(textAtDepth(depth)),
}));
