const HEAD = `#version 300 es
precision highp float;
uniform vec2 uViewport;
uniform vec2 uCenter;
uniform vec2 uTurn;
uniform vec2 uPointer;
uniform float uScale;
uniform float uTime;
uniform float uAge;
uniform float uPresence;
uniform float uLight;
uniform float uPixelRatio;

float bell(float x) {
  return exp(-x * x);
}

float hash(float seed) {
  return fract(sin(seed * 91.3458) * 47453.5453);
}

float hash2(vec2 seed) {
  return fract(sin(dot(seed, vec2(12.9898, 78.233))) * 43758.5453);
}
`;

export const VERTEX_HEAD = `${HEAD}
vec4 project(vec3 point) {
  float depth = 1.0 - point.z / 7.0;
  vec2 pixel = uCenter + vec2(point.x, -point.y) * uScale / depth;
  vec2 clip = vec2(pixel.x / uViewport.x * 2.0 - 1.0, 1.0 - pixel.y / uViewport.y * 2.0);
  return vec4(clip * depth, -point.z / 4.0 * depth, depth);
}

vec3 turned(vec3 point, vec2 turn) {
  vec2 yaw = vec2(sin(turn.x), cos(turn.x));
  vec2 pitch = vec2(sin(turn.y), cos(turn.y));
  vec3 side = vec3(point.x * yaw.y + point.z * yaw.x, point.y, point.z * yaw.y - point.x * yaw.x);
  return vec3(side.x, side.y * pitch.y - side.z * pitch.x, side.z * pitch.y + side.y * pitch.x);
}

vec4 shoot(vec3 point, vec3 aim, vec2 turn, float range, float focal) {
  vec3 seen = turned(point - aim, turn);
  float depth = range - seen.z;
  vec2 pixel = uCenter + vec2(seen.x, -seen.y) * uScale * focal / max(depth, 0.0001);
  vec2 clip = vec2(pixel.x / uViewport.x * 2.0 - 1.0, 1.0 - pixel.y / uViewport.y * 2.0);
  float near = range * 0.12;
  float far = range + 9.0;
  return vec4(clip * depth, ((far + near) * depth - 2.0 * far * near) / (far - near), depth);
}

vec2 rolled(vec2 point, float angle) {
  return vec2(point.x * cos(angle) - point.y * sin(angle), point.x * sin(angle) + point.y * cos(angle));
}
`;

export const FRAGMENT_HEAD = `${HEAD}
out vec4 outColor;

float spot(float core) {
  return 1.0 - smoothstep(core, 0.5, length(gl_PointCoord - 0.5));
}

float grain() {
  return hash2(floor(gl_FragCoord.xy)) - 0.5;
}

float noise(vec3 point) {
  vec3 cell = floor(point);
  vec3 local = fract(point);
  local = local * local * (3.0 - 2.0 * local);
  float seed = cell.x + cell.y * 57.0 + cell.z * 113.0;
  vec4 back = vec4(hash(seed), hash(seed + 1.0), hash(seed + 57.0), hash(seed + 58.0));
  vec4 front = vec4(hash(seed + 113.0), hash(seed + 114.0), hash(seed + 170.0), hash(seed + 171.0));
  vec4 layer = mix(back, front, local.z);
  vec2 row = mix(layer.xz, layer.yw, local.x);
  return mix(row.x, row.y, local.y);
}

float clouds(vec3 point) {
  float sum = 0.0;
  float weight = 0.5;
  for (int octave = 0; octave < 5; octave++) {
    sum += noise(point) * weight;
    point = point * 2.03 + 17.1;
    weight *= 0.5;
  }
  return sum;
}
`;
