export interface ExpertiseInterface {
  readonly name: string;
  readonly description: string;
  readonly skills: readonly string[];
}

export interface FactInterface {
  readonly label: string;
  readonly value: string;
  readonly href?: string;
}
