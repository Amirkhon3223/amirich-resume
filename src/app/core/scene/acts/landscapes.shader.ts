export const LANDSCAPES = `
float line(float x) {
  float cell = floor(x);
  float local = fract(x);
  return mix(hash(cell), hash(cell + 1.0), local * local * (3.0 - 2.0 * local));
}

float ridge(float x, float seed) {
  float sum = 0.0;
  float weight = 0.55;
  for (int octave = 0; octave < 6; octave++) {
    sum += (1.0 - abs(line(x + seed) * 2.0 - 1.0)) * weight;
    x = x * 2.13 + 3.7;
    weight *= 0.47;
  }
  return sum;
}

vec3 cityAtNight(vec2 place, vec2 shift) {
  vec3 color = mix(vec3(0.30, 0.24, 0.30), vec3(0.030, 0.050, 0.110), smoothstep(-0.35, 0.75, place.y));
  for (int layer = 0; layer < 4; layer++) {
    float near = float(layer);
    vec2 point = place + shift * (0.10 + near * 0.12);
    float width = 0.085 + near * 0.022;
    float column = floor(point.x / width + near * 13.7);
    float inside = fract(point.x / width + near * 13.7);
    float tall = hash(column + near * 71.0);
    float gap = 0.04 + 0.16 * hash(column + 3.0);
    float setback = step(gap, inside) * step(inside, 1.0 - gap * 0.5);
    float top = -0.02 + tall * tall * (0.80 - near * 0.13) - near * 0.10;
    float tower = step(0.90, tall) * bell((inside - 0.5) * 9.0) * 0.16;
    float isHouse = setback * step(point.y, top + tower);
    vec2 window = vec2(inside * (6.0 + near), point.y / (0.022 + near * 0.004));
    vec2 pane = abs(fract(window) - 0.5);
    float seed = hash2(floor(window) + column * 17.0);
    float lit = step(0.52, seed) * (1.0 - smoothstep(0.24, 0.36, pane.x)) * (1.0 - smoothstep(0.20, 0.34, pane.y));
    vec3 warm = mix(vec3(1.0, 0.70, 0.36), vec3(0.70, 0.84, 1.0), step(0.86, fract(seed * 19.0)));
    vec3 wall = mix(vec3(0.115, 0.115, 0.160), vec3(0.020, 0.026, 0.040), near / 3.0);
    color = mix(color, wall + warm * lit * (0.35 + near * 0.22), isHouse);
  }
  return color;
}

vec3 mountainsAtDawn(vec2 place, vec2 shift) {
  float glow = exp(-length((place - vec2(-0.55, 0.16)) * vec2(0.9, 1.5)) * 1.9);
  vec3 haze = mix(vec3(0.72, 0.62, 0.66), vec3(1.0, 0.74, 0.55), glow);
  vec3 color = mix(haze, vec3(0.20, 0.33, 0.56), smoothstep(-0.05, 1.05, place.y));
  float cloud = clouds(vec3(place.x * 1.7 + uTime * 0.02, place.y * 6.5, 3.0));
  color = mix(color, vec3(1.0, 0.82, 0.74), smoothstep(0.46, 0.78, cloud) * 0.8 * smoothstep(0.15, 0.5, place.y));
  for (int layer = 0; layer < 4; layer++) {
    float near = float(layer);
    vec2 point = place + shift * (0.05 + near * 0.13);
    float scale = 0.95 + near * 0.45;
    float seed = 11.0 + near * 23.0;
    float height = -0.36 - near * 0.10 + (0.98 - near * 0.23) * ridge(point.x * scale, seed);
    float slope = ridge(point.x * scale + 0.02, seed) - ridge(point.x * scale - 0.02, seed);
    float depth = height - point.y;
    float crags = noise(vec3(point.x * 13.0 + depth * 17.0, depth * 13.0 - point.x * 5.0, seed));
    crags += 0.5 * noise(vec3(point.x * 37.0 - depth * 41.0, depth * 34.0 + point.x * 9.0, seed));
    float sun = smoothstep(-0.05, 0.05, slope * exp(-max(depth, 0.0) * 5.0) + (crags - 0.75) * 0.13);
    float snow = smoothstep(0.52, 0.10, depth + (crags - 0.75) * 0.34) * (1.0 - near * 0.36);
    vec3 rock = mix(vec3(0.13, 0.15, 0.22), vec3(0.42, 0.33, 0.33), sun);
    vec3 white = mix(vec3(0.40, 0.49, 0.68), vec3(1.0, 0.86, 0.77), sun);
    vec3 body = mix(rock, white, clamp(snow, 0.0, 1.0));
    body = mix(body, haze, (0.56 - near * 0.17) + 0.40 * smoothstep(0.12, 0.62, depth));
    if (layer == 3) {
      float pines = height * 0.55 - 0.16 + 0.055 * abs(fract(point.x * 21.0) * 2.0 - 1.0) + 0.05 * hash(floor(point.x * 21.0));
      depth = pines - point.y;
      body = mix(vec3(0.035, 0.060, 0.075), haze * 0.5, smoothstep(0.0, 0.7, depth) * 0.4);
    }
    color = mix(color, body, smoothstep(-0.002, 0.002, depth));
  }
  return color;
}

vec3 sunsetSky(vec2 place) {
  vec3 color = mix(vec3(1.0, 0.56, 0.26), vec3(0.86, 0.36, 0.38), smoothstep(0.0, 0.34, place.y));
  color = mix(color, vec3(0.20, 0.20, 0.42), smoothstep(0.22, 1.05, place.y));
  float streaks = noise(vec3(place.x * 1.5 - uTime * 0.03, place.y * 13.0, 2.0)) * 0.65 + noise(vec3(place.x * 5.0, place.y * 30.0, 5.0)) * 0.35;
  color = mix(color, mix(vec3(1.0, 0.70, 0.44), vec3(0.42, 0.24, 0.38), smoothstep(0.1, 0.8, place.y)), smoothstep(0.50, 0.78, streaks) * 0.75);
  float reach = length(place - vec2(0.42, 0.15));
  return color + vec3(1.0, 0.72, 0.36) * exp(-reach * 5.0) * 0.75 + vec3(1.0, 0.92, 0.72) * smoothstep(0.082, 0.074, reach);
}

vec3 seaAtSunset(vec2 place, vec2 shift) {
  vec2 point = place + shift * 0.08;
  if (point.y > 0.0) {
    return sunsetSky(point);
  }
  float far = 0.10 / (0.012 - point.y);
  float swell = noise(vec3(point.x * far * 5.0, far * 9.0 + uTime * 0.9, uTime * 0.5));
  float ripple = noise(vec3(point.x * far * 17.0 + 4.0, far * 31.0 + uTime * 1.9, uTime));
  float wave = swell * 0.6 + ripple * 0.4 - 0.5;
  vec3 color = sunsetSky(vec2(point.x + wave * 0.10, -point.y * 1.4 + abs(wave) * 0.22)) * vec3(0.44, 0.42, 0.52);
  color = mix(color, vec3(0.05, 0.12, 0.20), smoothstep(0.0, 0.6, -point.y) * 0.62 + wave * 0.25);
  float path = bell((point.x - 0.42) / (0.07 - point.y * 0.46));
  color += vec3(1.0, 0.66, 0.34) * path * smoothstep(0.06, 0.24, wave) * 1.2;
  return color + vec3(1.0, 0.6, 0.3) * exp(point.y * 40.0) * 0.18;
}

vec3 landscape(float index, vec2 place, vec2 shift) {
  if (index < 0.5) {
    return cityAtNight(place, shift);
  }
  return index < 1.5 ? mountainsAtDawn(place, shift) : seaAtSunset(place, shift);
}
`;
