export const wrapIndex = (index: number, count: number): number =>
  ((index % count) + count) % count;

export const shortestOffset = (from: number, to: number, count: number): number => {
  const offset = wrapIndex(to - from, count);
  return offset > count / 2 ? offset - count : offset;
};
