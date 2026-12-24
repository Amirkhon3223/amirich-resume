import type { PointType, SceneShapeType } from '../interfaces/scene/scene.type';

export const RIBBON_COUNT = 3;
export const RIBBON_POINTS = 72;

const SMOOTHING_PASSES = 4;
const TAU = Math.PI * 2;
const JOINT_OVERLAP = 0.015;
const SIGN_LIFT = 0.26;

const smooth = (points: readonly PointType[]): readonly PointType[] => {
  const cut = (from: PointType, to: PointType, share: number): PointType => [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share,
    (from[2] ?? 0) + ((to[2] ?? 0) - (from[2] ?? 0)) * share,
  ];

  return [
    points[0],
    ...points.slice(1).flatMap((point, index) => [cut(points[index], point, 0.22), cut(points[index], point, 0.78)]),
    points[points.length - 1],
  ];
};

const rounded = (points: readonly PointType[]): readonly PointType[] =>
  Array.from({ length: SMOOTHING_PASSES }).reduce<readonly PointType[]>(smooth, points);

const curve = (count: number, at: (share: number) => PointType): readonly PointType[] =>
  Array.from({ length: count }, (_, index) => at(index / (count - 1)));

const arc = (x: number, y: number, radius: number, from: number, to: number): readonly PointType[] =>
  curve(40, (share) => {
    const angle = from + (to - from) * share;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });

const resample = (points: readonly PointType[], start = 0, end = 1): number[] => {
  const lengths = points.reduce<number[]>((sums, [x, y, z = 0], index) => {
    const [px, py, pz = 0] = points[Math.max(index - 1, 0)];
    return [...sums, (sums[index - 1] ?? 0) + Math.hypot(x - px, y - py, z - pz)];
  }, []);
  const total = lengths[lengths.length - 1];

  return Array.from({ length: RIBBON_POINTS }).flatMap((_, step) => {
    const distance = (start + (end - start) * (step / (RIBBON_POINTS - 1))) * total;
    const next = Math.max(1, lengths.findIndex((length) => length >= distance));
    const from = points[next - 1];
    const to = points[next];
    const share = (distance - lengths[next - 1]) / (lengths[next] - lengths[next - 1] || 1);
    return [0, 1, 2].map((axis) => (from[axis] ?? 0) + ((to[axis] ?? 0) - (from[axis] ?? 0)) * share);
  });
};

const ribbons = (...lines: readonly (readonly PointType[])[]): Float32Array => {
  const [first, ...rest] = lines;
  const pieces = RIBBON_COUNT - rest.length;

  return new Float32Array([
    ...Array.from({ length: pieces }).flatMap((_, piece) =>
      resample(
        first,
        Math.max(piece / pieces - JOINT_OVERLAP, 0),
        Math.min((piece + 1) / pieces + JOINT_OVERLAP, 1),
      ),
    ),
    ...rest.flatMap((line) => resample(line)),
  ]);
};

const sign = (...lines: readonly (readonly PointType[])[]): Float32Array =>
  ribbons(...lines.map((line) => line.map(([x, y, z = 0]): PointType => [x, y + SIGN_LIFT, z])));

const coil = curve(220, (share) => {
  const angle = share * TAU * 2.35 + Math.PI * 0.86;
  const radius = 1.12 - share * 0.12;
  return [Math.cos(angle) * radius, -1.12 + share * 1.46, Math.sin(angle) * radius * 0.72];
});

const globe = curve(120, (share) => {
  const angle = share * TAU * 1.04;
  return [Math.cos(angle) * 0.6, Math.sin(angle) * 0.6];
});

const orbit = curve(120, (share) => {
  const angle = share * TAU;
  const x = Math.cos(angle) * 1.1;
  return [x, x * 0.32 + Math.sin(angle) * 0.12, Math.sin(angle) * 1.1];
});

export const SceneShapes: Readonly<Record<SceneShapeType, Float32Array>> = {
  portrait: ribbons(coil),
  seven: sign(rounded([[-0.78, 0.92], [0.78, 0.92], [-0.12, -1]]), [[-0.42, -0.06, 0.2], [0.62, -0.06, 0.2]]),
  letter: sign([[-0.86, -0.95], [0, 1]], [[0, 1], [0.86, -0.95]], [[-0.52, -0.3, 0.16], [0.52, -0.3, 0.16]]),
  planet: sign(globe, orbit),
  window: sign(
    rounded([[0, 0.8], [1.15, 0.8], [1.15, -0.8], [-1.15, -0.8], [-1.15, 0.8], [0.15, 0.8]]),
    [[-1.08, 0.34], [1.08, 0.34]],
  ),
  code: sign(
    rounded([[-0.62, 0.68], [-1.24, 0], [-0.62, -0.68]]),
    [[0.24, 0.95], [-0.24, -0.95]],
    rounded([[0.62, 0.68], [1.24, 0], [0.62, -0.68]]),
  ),
  bubble: sign(
    rounded([[-0.4, -0.55], [-0.72, -1.05], [-0.95, -0.4], [-1.15, 0.85], [0, 0.95], [1.15, 0.85], [1.15, -0.6], [0.2, -0.6], [-0.4, -0.55]]),
    [[-0.5, 0.2, 0.1], [0.5, 0.2, 0.1]],
  ),
  check: sign(rounded([[-1, 0.02], [-0.28, -0.72], [1.05, 0.85]])),
  at: sign([
    ...arc(0, 0, 0.4, 0.5, TAU),
    ...rounded([[0.4, 0], [0.44, -0.42], [0.84, -0.5], [1.03, -0.06]]),
    ...arc(0, 0, 1.03, 0, TAU * 0.86),
  ]),
};
