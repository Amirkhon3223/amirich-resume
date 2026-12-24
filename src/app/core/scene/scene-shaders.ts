const PROJECTION = `#version 300 es
precision highp float;
uniform vec2 uViewport;
uniform vec2 uCenter;
uniform float uScale;

vec4 project(vec3 point) {
  float depth = 1.0 - point.z / 7.0;
  vec2 pixel = uCenter + vec2(point.x, -point.y) * uScale / depth;
  vec2 clip = vec2(pixel.x / uViewport.x * 2.0 - 1.0, 1.0 - pixel.y / uViewport.y * 2.0);
  return vec4(clip * depth, -point.z / 4.0 * depth, depth);
}
`;

const LIGHT = `#version 300 es
precision highp float;
uniform vec2 uPointer;
uniform float uLight;
uniform float uTime;
uniform float uPixelRatio;
uniform float uReach;
out vec4 outColor;

float grain(vec2 pixel) {
  return fract(sin(dot(floor(pixel), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
}

float lightAt(vec2 pixel) {
  float nearPointer = 1.0 - smoothstep(0.0, uReach, distance(pixel, uPointer));
  return max(uLight, nearPointer * nearPointer);
}
`;

export const RIBBON_VERTEX = `${PROJECTION}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
out vec3 vPosition;
out vec3 vNormal;

void main() {
  vPosition = aPosition;
  vNormal = aNormal;
  gl_Position = project(aPosition);
}`;

export const RIBBON_FRAGMENT = `${LIGHT}
in vec3 vPosition;
in vec3 vNormal;
uniform float uHeight;

float softbox(vec3 ray, vec3 direction, float size, float blur) {
  return smoothstep(size, size + blur, dot(ray, normalize(direction)));
}

vec3 palette(float share) {
  vec3 ice = vec3(0.60, 0.86, 1.00);
  vec3 mint = vec3(0.30, 0.95, 0.72);
  vec3 lime = vec3(0.86, 1.00, 0.32);
  vec3 coral = vec3(1.00, 0.47, 0.36);
  float turn = fract(share) * 4.0;
  vec3 color = mix(coral, lime, smoothstep(0.0, 1.0, turn));
  color = mix(color, mint, smoothstep(1.0, 2.0, turn));
  color = mix(color, ice, smoothstep(2.0, 3.0, turn));
  return mix(color, coral, smoothstep(3.0, 4.0, turn));
}

void main() {
  vec3 normal = normalize(vNormal);
  vec3 view = normalize(vec3(-vPosition.xy, 7.0 - vPosition.z));
  vec3 ray = reflect(-view, normal);
  float facing = max(dot(normal, view), 0.0);
  float edge = pow(1.0 - facing, 3.0);
  float above = normal.y * 0.5 + 0.5;

  float key = softbox(ray, vec3(-0.55, 0.8, 0.55), 0.955, 0.03);
  float strip = softbox(ray, vec3(0.95, 0.25, 0.15), 0.90, 0.09);
  float glow = softbox(ray, vec3(-0.2, 1.0, 0.1), 0.35, 0.65);

  vec3 dark = mix(vec3(0.020, 0.022, 0.027), vec3(0.085, 0.092, 0.108), above);
  dark += vec3(0.16, 0.18, 0.21) * glow + vec3(0.17, 0.20, 0.24) * edge;
  dark += vec3(0.92, 0.96, 1.0) * key + vec3(0.30, 0.36, 0.42) * strip;

  vec3 tint = palette(vPosition.x * 0.16 + vPosition.y * 0.20 + normal.y * 0.15 + uTime * 0.02 + 0.45);
  vec3 bright = tint * (0.50 + 0.52 * above) + tint * edge * 0.35;
  bright += vec3(1.0) * (key * 0.9 + strip * 0.35 + glow * 0.12);

  vec2 pixel = vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y) / uPixelRatio;
  vec3 color = mix(dark, bright, lightAt(pixel));
  color *= 0.72 + 0.28 * smoothstep(-1.3, 0.5, vPosition.z);
  outColor = vec4(color + grain(gl_FragCoord.xy) * 0.045, 1.0);
}`;

export const PORTRAIT_VERTEX = `#version 300 es
layout(location = 0) in vec2 aCorner;
uniform vec2 uViewport;
uniform vec4 uRect;
out vec2 vUv;

void main() {
  vUv = aCorner;
  vec2 pixel = uRect.xy + aCorner * uRect.zw;
  gl_Position = vec4(pixel.x / uViewport.x * 2.0 - 1.0, 1.0 - pixel.y / uViewport.y * 2.0, 0.0, 1.0);
}`;

export const PORTRAIT_FRAGMENT = `${LIGHT}
in vec2 vUv;
uniform sampler2D uImage;
uniform float uHeight;
uniform float uOpacity;

void main() {
  vec4 photo = texture(uImage, vUv);
  vec3 color = photo.rgb / max(photo.a, 0.001);
  float luminance = dot(color, vec3(0.299, 0.587, 0.114));
  vec3 dark = vec3(0.93, 0.97, 1.0) * pow(luminance, 1.25) * 0.78;
  vec2 pixel = vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y) / uPixelRatio;
  color = mix(dark, color, lightAt(pixel)) + grain(gl_FragCoord.xy) * 0.045;
  float alpha = smoothstep(0.05, 0.95, photo.a) * uOpacity;
  outColor = vec4(color * alpha, alpha);
}`;
