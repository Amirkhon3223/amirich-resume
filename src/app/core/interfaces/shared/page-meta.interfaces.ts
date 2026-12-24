export type StructuredNodeType = Readonly<Record<string, unknown>>;

export interface PageImageInterface {
  readonly path: string;
  readonly alt: string;
}

export interface PageMetaInterface {
  readonly title: string;
  readonly description: string;
  readonly path: string;
  readonly image: PageImageInterface;
  readonly graph: readonly StructuredNodeType[];
}
