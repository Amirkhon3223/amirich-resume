import { Captions } from '../data/captions.data';

const wallCount = Captions.length;

export const RoomConfig = {
  wallCount,
  wallAngle: 360 / wallCount,
  visibleNeighbours: 2,
  tourIntervalMs: 11_000,
  easingPerSecond: 3.6,
  settledAngle: 0.01,
} as const;
