export const randomValues = (count: number): Float32Array => {
  let seed = 7;

  return Float32Array.from({ length: count }, () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  });
};
