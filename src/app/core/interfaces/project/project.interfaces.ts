import type { ProjectLayoutType } from './project.type';

export interface ProjectInterface {
  readonly title: string;
  readonly description: string;
  readonly href: string;
}

export interface FeaturedProjectInterface extends ProjectInterface {
  readonly layout: ProjectLayoutType;
  readonly stack: readonly string[];
  readonly desktopImage?: string;
  readonly phoneImage?: string;
}
