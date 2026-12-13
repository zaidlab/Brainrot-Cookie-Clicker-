export interface GameSystem {
  readonly id: string;
  init(): void;
  update?(dt: number): void;
  dispose(): void;
}
