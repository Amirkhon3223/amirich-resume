import { FRAGMENT_HEAD, VERTEX_HEAD } from '../../gl/glsl';
import { BLOCK, PARK, SHORE, STREET } from './city-plan';
import { CITY_VIEW } from './city-view.shader';

const TOWER_Z = 6 * BLOCK;

export const BUILDING_VERTEX = `${VERTEX_HEAD}${CITY_VIEW}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aPlace;
layout(location = 3) in vec2 aSize;
out vec3 vWall;
out vec3 vNormal;
flat out float vSeed;
uniform float uStand;
uniform vec2 uShop;

void main() {
  float reach = length(aPlace.xy);
  float rise = 1.0 - exp(-max(uAge - reach * 0.55, 0.0) * 3.2);
  vec2 camera = uAim.xz + vec2(-sin(uShot.x), cos(uShot.x)) * cos(uShot.y) * uRange;
  vec2 way = camera - uAim.xz;
  float along = clamp(dot(aPlace.xy - uAim.xz, way) / dot(way, way), 0.0, 1.0);
  float aside = distance(aPlace.xy, uAim.xz + way * along);
  float isFront = step(aPlace.y, uShop.y - 0.03);
  float parting = isFront * (1.0 - smoothstep(0.19, 0.27, aside)) * smoothstep(0.25, 0.7, uZoom);
  float height = aPlace.z * rise * uPresence * uStand * (1.0 - parting);
  vec3 point = vec3(aPlace.x, 0.0, aPlace.y) + vec3(aPosition.x * aSize.x, aPosition.y * height, aPosition.z * aSize.y) * step(0.0005, height);
  vWall = point;
  vNormal = aNormal;
  vSeed = aPlace.w;
  gl_Position = cityView(point);
}`;

export const BUILDING_FRAGMENT = `${FRAGMENT_HEAD}
in vec3 vWall;
in vec3 vNormal;
flat in float vSeed;

void main() {
  float along = abs(vNormal.x) > 0.5 ? vWall.z : vWall.x;
  vec2 cell = vec2(along / 0.0165, vWall.y / 0.024);
  vec2 inner = abs(fract(cell) - 0.5);
  float detail = 1.0 - smoothstep(0.35, 0.95, max(fwidth(cell.x), fwidth(cell.y)));
  float pane = (1.0 - smoothstep(0.24, 0.36, inner.x)) * (1.0 - smoothstep(0.24, 0.34, inner.y));
  float seed = hash2(floor(cell) + vSeed * 91.0 + vNormal.xz * 7.0);
  float blink = step(0.985, hash(floor(uTime * 0.5 + seed * 40.0) + seed * 13.0));
  float isLit = step(0.56 - vSeed * 0.2, seed) * (1.0 - blink);
  float windows = mix(0.24, pane * isLit * (0.7 + 0.9 * fract(seed * 17.0)), detail);

  vec3 warm = mix(vec3(1.0, 0.72, 0.38), vec3(0.72, 0.86, 1.0), step(0.82, fract(vSeed * 7.0 + seed)));
  float side = 0.55 + 0.45 * abs(vNormal.x);
  vec3 color = vec3(0.030, 0.037, 0.050) * side + vec3(0.10, 0.075, 0.045) * exp(-vWall.y * 9.0);
  color += warm * windows * side * (1.0 - abs(vNormal.y)) * (1.0 + uLight * 0.6);
  color += abs(vNormal.y) * vec3(0.045, 0.055, 0.072);
  outColor = vec4(color + grain() * 0.02, 1.0);
}`;

export const GROUND_VERTEX = `${VERTEX_HEAD}${CITY_VIEW}
layout(location = 0) in vec2 aCorner;
out vec2 vGround;

void main() {
  vGround = aCorner * 1.7;
  gl_Position = cityView(vec3(vGround.x, 0.0, vGround.y));
}`;

export const GROUND_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vGround;
uniform float uZoom;
uniform float uToronto;
uniform vec2 uShop;

float traffic(float along, float lane, float way) {
  float speed = (0.10 + 0.08 * hash(lane)) * way;
  float place = along * 9.0 - uTime * speed * 9.0 + hash(lane + 5.0) * 30.0;
  float isCar = step(0.45, hash(floor(place) + lane * 31.0));
  return isCar * bell((fract(place) - 0.5) * 7.0);
}

void main() {
  vec2 block = vGround / ${BLOCK} + 0.5;
  vec2 street = abs(fract(block) - 0.5);
  vec2 near = smoothstep(0.38, 0.5, street);
  float reach = length(vGround);
  float inside = 1.0 - smoothstep(1.24, 1.42, reach);
  float opening = smoothstep(reach * 0.5, reach * 0.5 + 0.7, uAge);

  vec2 park = abs(vGround / ${BLOCK} - vec2(0.0, ${((PARK.from + PARK.to) / 2).toFixed(1)}));
  float isPark = step(park.x, ${(PARK.halfWidth + 0.45).toFixed(2)}) * (1.0 - uToronto) * step(park.y, ${((PARK.to - PARK.from) / 2 + 0.45).toFixed(2)});

  vec2 line = floor(block + 0.5);
  vec3 cars = vec3(1.0, 0.80, 0.52) * traffic(vGround.y, line.x, 1.0) * near.x;
  cars += vec3(1.0, 0.26, 0.18) * traffic(vGround.x, line.y + 40.0, -1.0) * near.y;
  vec3 color = vec3(0.16, 0.105, 0.05) * max(near.x, near.y) + cars * 1.1;

  float trees = noise(vec3(vGround * 34.0, 1.0));
  float lamps = smoothstep(0.80, 0.92, noise(vec3(vGround * 46.0, 7.0)));
  color = mix(color, vec3(0.018, 0.13, 0.075) * (0.5 + trees) + vec3(1.0, 0.8, 0.5) * lamps * 0.8, isPark);

  float isLake = uToronto * smoothstep(${(SHORE - 0.02).toFixed(2)}, ${(SHORE + 0.01).toFixed(2)}, vGround.y);
  float glints = smoothstep(0.66, 0.86, noise(vec3(vGround.x * 30.0, vGround.y * 120.0, uTime * 0.7)));
  color = mix(color, vec3(0.020, 0.050, 0.095) + vec3(0.75, 0.62, 0.45) * glints * 0.34, isLake);

  float away = (uShop.y - vGround.y) / ${STREET.metre};
  float road = smoothstep(0.05, 0.0, abs(away - ${STREET.middle.toFixed(1)}) - ${STREET.halfWidth.toFixed(1)});
  road = max(road, smoothstep(0.428, 0.432, street.x));
  float wear = noise(vec3(vGround * 420.0, 3.0)) * 0.6 + noise(vec3(vGround * 1400.0, 5.0)) * 0.4;
  float puddles = smoothstep(0.42, 0.62, noise(vec3(vGround * vec2(60.0, 130.0), 9.0)));
  vec3 pavement = vec3(0.115, 0.112, 0.112) * (0.65 + wear * 0.5);
  pavement *= 0.72 + 0.28 * smoothstep(0.02, 0.07, abs(fract(vGround.x * 90.0) - 0.5));
  vec3 asphalt = vec3(0.034, 0.038, 0.047) * (0.7 + wear * 0.7);
  float dashes = smoothstep(0.08, 0.05, abs(away - ${STREET.middle.toFixed(1)})) * step(0.45, fract(vGround.x * 26.0));
  float curb = bell((abs(away - ${STREET.middle.toFixed(1)}) - ${(STREET.halfWidth + 0.12).toFixed(2)}) * 7.0) * (1.0 - smoothstep(0.42, 0.43, street.x));
  vec3 closeUp = mix(pavement, asphalt, road);
  closeUp += vec3(0.20, 0.19, 0.17) * curb + vec3(0.42, 0.34, 0.12) * dashes;
  closeUp += vec3(0.30, 0.17, 0.07) * exp(-distance(vGround, uShop) * 17.0);
  float close = smoothstep(0.62, 0.95, uZoom);
  color = mix(color, closeUp, close);

  float alpha = inside * opening * uPresence;
  outColor = vec4(color * alpha * (1.0 + uLight * 0.5), alpha * mix(0.6, 0.93 - puddles * 0.42, close));
}`;

export const SHOP_VERTEX = `${VERTEX_HEAD}${CITY_VIEW}
layout(location = 0) in vec4 aPosition;
layout(location = 1) in vec2 aPlace;
uniform vec2 uShop;
uniform float uMirror;
uniform float uStand;
uniform float uOpen;
out vec2 vPlace;
out float vHeight;

void main() {
  vec3 point = aPosition.xyz;
  point.z *= mix(1.0, uOpen, aPosition.w);
  point.y += (1.0 - uOpen) * aPosition.w * 0.006;
  point.y *= uStand * uPresence * mix(1.0, -1.0, uMirror);
  vPlace = aPlace;
  vHeight = aPosition.y;
  gl_Position = cityView(vec3(uShop.x, 0.0, uShop.y) + point);
}`;

export const SHOP_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vPlace;
in float vHeight;
uniform sampler2D uAtlas;
uniform float uMirror;

void main() {
  vec4 color = uMirror > 0.5 ? texture(uAtlas, vPlace + vec2(noise(vec3(gl_FragCoord.xy * 0.05, 1.0)) - 0.5, 0.0) * 0.012, 2.6) : texture(uAtlas, vPlace);
  if (color.a < 0.02) {
    discard;
  }
  color.rgb *= mix(1.0 + uLight * 0.2, 0.9, uMirror);
  outColor = color * uPresence;
}`;

export const TOWER_VERTEX = `${VERTEX_HEAD}${CITY_VIEW}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aColor;
uniform float uStand;
out vec3 vNormal;
out vec4 vColor;

void main() {
  vNormal = turned(aNormal, uShot);
  vColor = aColor;
  gl_Position = cityView(aPosition * vec3(1.0, uStand * uPresence, 1.0) + vec3(0.0, 0.0, ${TOWER_Z}));
}`;

export const TOWER_FRAGMENT = `${FRAGMENT_HEAD}
in vec3 vNormal;
in vec4 vColor;

void main() {
  float key = max(dot(normalize(vNormal), normalize(vec3(-0.6, 0.3, 0.7))), 0.0);
  vec3 color = vColor.rgb * (0.12 + key * 0.55 + vColor.a * (0.8 + 0.2 * sin(uTime * 2.6)));
  outColor = vec4(color * uPresence, uPresence);
}`;
