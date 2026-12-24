export interface ProjectInterface {
  readonly title: string;
  readonly description: string;
  readonly href: string;
}

export interface WorkInterface extends ProjectInterface {
  readonly image: string;
  readonly tone: string;
  readonly stack: string;
}
