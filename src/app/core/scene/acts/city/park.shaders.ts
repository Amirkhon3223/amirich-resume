import { FRAGMENT_HEAD, VERTEX_HEAD } from '../../gl/glsl';
import { CITY_VIEW } from './city-view.shader';

export const PARK_METRE = 0.0045;
export const BANK = -11.5;
export const FAR_SHORE = -72;
export const LAMP_LAP = 16;

const SKYLINE = { distance: -640, center: -270, halfWidth: 900, height: 620 } as const;
const REFLECTED = 'uniform float uMirror;';

const PARK_VIEW = `${CITY_VIEW}
const float METRE = ${PARK_METRE};
`;

export const SKY_VERTEX = `${VERTEX_HEAD}${PARK_VIEW}${REFLECTED}
layout(location = 0) in vec2 aCorner;
out vec2 vPlace;

void main() {
  vPlace = vec2(aCorner.x * ${SKYLINE.halfWidth.toFixed(1)}, (aCorner.y * 0.5 + 0.5) * ${SKYLINE.height.toFixed(1)});
  vec3 point = vec3(${SKYLINE.center.toFixed(1)} + vPlace.x, vPlace.y * mix(1.0, -1.0, uMirror), ${SKYLINE.distance.toFixed(1)});
  gl_Position = cityView(point * METRE);
}`;

export const SKY_FRAGMENT = `${FRAGMENT_HEAD}${REFLECTED}
in vec2 vPlace;

const vec4 LANDMARKS[11] = vec4[11](
  vec4(-150.0, 11.0, 268.0, 2.0),
  vec4(-64.0, 17.0, 236.0, 1.0),
  vec4(-104.0, 20.0, 206.0, 3.0),
  vec4(38.0, 15.0, 292.0, 2.0),
  vec4(94.0, 24.0, 172.0, 0.0),
  vec4(150.0, 18.0, 222.0, 1.0),
  vec4(-206.0, 27.0, 158.0, 4.0),
  vec4(206.0, 30.0, 146.0, 4.0),
  vec4(-14.0, 25.0, 148.0, 4.0),
  vec4(-262.0, 22.0, 196.0, 3.0),
  vec4(262.0, 21.0, 188.0, 0.0)
);

vec3 skyAt(vec2 place) {
  float height = place.y / ${SKYLINE.height.toFixed(1)};
  vec3 sky = mix(vec3(0.230, 0.235, 0.370), vec3(0.040, 0.062, 0.140), smoothstep(0.08, 0.66, height));
  sky += vec3(0.78, 0.36, 0.20) * exp(-height * 6.0) * (0.75 + 0.35 * sin(place.x * 0.004 + 1.0));
  float cloud = clouds(vec3(place * vec2(0.0045, 0.013), uTime * 0.012));
  sky += vec3(0.30, 0.19, 0.20) * smoothstep(0.46, 0.80, cloud) * exp(-height * 2.6) * 0.55;
  return sky;
}

vec3 wallAt(vec2 local, float seed, float kind, float haze, vec3 sky) {
  vec2 cell = kind == 1.0 ? vec2(5.6, 5.6) : vec2(3.4, 4.0);
  vec2 grid = local / cell;
  vec2 inner = abs(fract(grid) - 0.5);
  float detail = 1.0 - smoothstep(0.4, 1.0, max(fwidth(grid.x), fwidth(grid.y)));
  float pane = step(inner.x, 0.30) * step(inner.y, 0.32);
  float chance = hash2(floor(grid) + seed * 57.0);
  float isLit = step(kind == 2.0 ? 0.74 : 0.62, chance);
  vec3 warm = mix(vec3(1.0, 0.70, 0.36), vec3(0.78, 0.88, 1.0), step(0.80, fract(chance * 9.0 + seed)));
  vec3 wall = mix(vec3(0.046, 0.055, 0.088), vec3(0.092, 0.076, 0.088), fract(seed * 5.0));
  wall += vec3(0.16, 0.09, 0.05) * smoothstep(0.4, 1.0, fract(seed * 3.0)) * 0.35;
  wall += warm * mix(0.15, pane * isLit * (0.40 + 0.70 * fract(chance * 23.0)), detail * (1.0 - uMirror * 0.75));
  return mix(wall, sky, haze);
}

void main() {
  vec2 place = vPlace;
  if (uMirror > 0.5) {
    place.x += (noise(vec3(place.y * 0.16, place.x * 0.01, uTime * 0.7)) - 0.5) * (4.0 + place.y * 0.05);
  }
  vec3 sky = skyAt(place);
  vec3 color = sky;

  for (int layer = 0; layer < 3; layer++) {
    float index = float(layer);
    float width = 34.0 - index * 5.0;
    float column = floor(place.x / width + index * 0.37);
    float seed = hash(column * 1.7 + index * 41.0 + 3.0);
    float roof = 118.0 - index * 30.0 + seed * (62.0 - index * 12.0);
    float tank = step(abs(fract(place.x / width + index * 0.37) - 0.35), 0.09) * 9.0 * step(0.5, fract(seed * 7.0));
    vec2 local = vec2((fract(place.x / width + index * 0.37)) * width, place.y);
    if (place.y < roof + tank) {
      color = place.y > roof ? mix(vec3(0.03), sky, 0.4) : wallAt(local, seed, 0.0, 0.42 - index * 0.13, sky);
    }

    if (layer == 1) {
      for (int item = 0; item < 11; item++) {
        vec4 tower = LANDMARKS[item];
        float up = place.y / tower.z;
        float halfWidth = tower.y;
        halfWidth *= tower.w == 2.0 ? 1.0 - floor(smoothstep(0.35, 1.0, up) * 6.0) / 8.0 : 1.0;
        halfWidth *= tower.w == 3.0 ? 1.0 - floor(max(up - 0.55, 0.0) * 6.0) * 0.22 : 1.0;
        halfWidth *= tower.w == 4.0 && up > 0.86 ? 1.0 - (up - 0.86) * 4.2 : 1.0;
        float away = abs(place.x - tower.x);
        if (away < halfWidth && up < 1.0) {
          float face = 0.10 * step(0.0, place.x - tower.x);
          color = wallAt(vec2(place.x - tower.x + 200.0, place.y), hash(tower.x), tower.w, 0.14 + face, sky);
          color = tower.w == 4.0 && up > 0.86 ? mix(vec3(0.10, 0.23, 0.20), vec3(0.9, 0.62, 0.32), 0.18 * (1.0 - up) * 7.0) : color;
          color += vec3(1.0, 0.72, 0.42) * smoothstep(0.965, 1.0, up) * 0.75 * step(tower.w, 3.5);
        }
        color += vec3(1.0, 0.10, 0.07) * exp(-distance(place, vec2(tower.x, tower.z + 4.0)) * 0.45) * step(180.0, tower.z) * (0.6 + 0.4 * sin(uTime * 2.0 + tower.x));
      }
    }
  }

  color *= 1.0 + uLight * 0.2;
  outColor = vec4((color + grain() * 0.014) * uPresence, uPresence);
}`;

export const FLAT_VERTEX = `${VERTEX_HEAD}${PARK_VIEW}
layout(location = 0) in vec2 aCorner;
uniform vec4 uArea;
out vec2 vGround;

void main() {
  vGround = mix(uArea.xy, uArea.zw, aCorner * 0.5 + 0.5);
  gl_Position = cityView(vec3(vGround.x, 0.0, vGround.y) * METRE);
}`;

export const WATER_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vGround;

void main() {
  float away = -vGround.y;
  float fine = 1.0 - smoothstep(30.0, 150.0, away);
  float wave = noise(vec3(vGround.x * 0.55 + uTime * 0.25, vGround.y * 2.1 - uTime * 0.5, uTime * 0.35));
  wave = mix(0.5, wave * 0.6 + 0.4 * noise(vec3(vGround.x * 1.7, vGround.y * 6.0 + uTime, uTime * 0.6)), fine);
  vec3 color = vec3(0.020, 0.034, 0.062);
  color += vec3(0.44, 0.34, 0.33) * smoothstep(0.56, 0.86, wave) * 0.30;
  color += vec3(0.85, 0.52, 0.28) * smoothstep(0.66, 0.92, wave) * exp(-abs(away - 20.0) * 0.06) * 0.20;
  float alpha = mix(0.54, 0.36, smoothstep(10.0, 90.0, away)) + (wave - 0.5) * 0.30;
  float isLand = smoothstep(0.0, 0.5, away + ${FAR_SHORE.toFixed(1)} + 5.0 * noise(vec3(vGround.x * 0.16, 2.0, 5.0)) - 2.0);
  vec3 lawn = vec3(0.045, 0.062, 0.040) * (0.6 + 0.8 * noise(vec3(vGround * 0.6, 8.0))) + vec3(0.10, 0.055, 0.02) * exp(-abs(away - 78.0) * 0.12);
  outColor = mix(vec4(color * alpha * 1.4, alpha), vec4(lawn, 1.0), isLand) * uPresence;
}`;

export const BANK_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vGround;
uniform float uDrive;

void main() {
  vec2 place = vec2(vGround.x + uDrive, vGround.y);
  float shore = ${BANK.toFixed(1)} + 0.9 * noise(vec3(place.x * 0.35, 1.0, 1.0));
  if (vGround.y < shore) {
    discard;
  }
  float wear = noise(vec3(place * 3.2, 2.0)) * 0.55 + noise(vec3(place * 11.0, 4.0)) * 0.45;
  float isRoad = smoothstep(-3.62, -3.55, vGround.y);
  float isWalk = smoothstep(-6.32, -6.25, vGround.y) * (1.0 - smoothstep(-3.86, -3.82, vGround.y));
  vec3 grass = mix(vec3(0.030, 0.060, 0.034), vec3(0.085, 0.095, 0.040), wear);
  vec3 walk = vec3(0.135, 0.125, 0.120) * (0.72 + wear * 0.5);
  vec2 slab = abs(fract(place * vec2(0.7, 1.0)) - 0.5);
  walk *= 0.76 + 0.24 * smoothstep(0.5, 0.47, max(slab.x, slab.y));
  vec3 road = vec3(0.058, 0.060, 0.072) * (0.74 + wear * 0.55);
  vec3 color = mix(grass, walk, isWalk);
  color = mix(color, road, isRoad);
  color += vec3(0.17, 0.16, 0.15) * step(-3.86, vGround.y) * step(vGround.y, -3.58);

  vec2 cell = floor(place * 2.6);
  vec2 lying = fract(place * 2.6) - 0.5 - (vec2(hash2(cell), hash2(cell + 7.0)) - 0.5) * 0.6;
  float turn = hash2(cell + 3.0) * 6.28;
  lying = vec2(lying.x * cos(turn) - lying.y * sin(turn), lying.x * sin(turn) + lying.y * cos(turn));
  float heap = 0.16 + 0.55 * exp(-abs(vGround.y + 3.4) * 1.3) + 0.35 * step(vGround.y, -6.3);
  float isLeaf = step(length(lying * vec2(1.0, 2.0)), 0.17) * step(hash2(cell + 11.0), heap);
  vec3 leaf = mix(vec3(0.36, 0.17, 0.035), vec3(0.28, 0.055, 0.03), hash2(cell + 19.0));
  color = mix(color, leaf * 0.72, isLeaf);

  float lap = mod(place.x + ${(LAMP_LAP / 2).toFixed(1)}, ${LAMP_LAP.toFixed(1)}) - ${(LAMP_LAP / 2).toFixed(1)};
  float pool = exp(-length(vec2(lap, (vGround.y + 4.3) * 1.15)) * 0.42);
  float wet = smoothstep(0.30, 0.80, noise(vec3(place * vec2(0.45, 1.1), 6.0)) * 0.62 + noise(vec3(place * vec2(1.7, 4.0), 9.0)) * 0.38) * isRoad;
  float streak = bell(lap * 1.6) * smoothstep(-4.3, -2.0, vGround.y) * exp(-(vGround.y + 3.0) * 0.16);
  vec3 lit = color * (0.62 + vec3(5.6, 4.0, 2.5) * pool);
  lit += vec3(1.0, 0.66, 0.34) * streak * wet * 0.55 + vec3(0.17, 0.13, 0.19) * wet * 0.26;
  lit += color * vec3(3.0, 1.9, 0.9) * exp(-length(vGround - vec2(-0.2, 0.0)) * 0.55);
  float cover = 1.0 - wet * 0.62;
  outColor = vec4((lit * (1.0 + uLight * 0.25) + grain() * 0.012) * cover, cover) * uPresence;
}`;

export const LEAF_VERTEX = `${VERTEX_HEAD}${PARK_VIEW}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aLeaf;
uniform float uDrive;
out vec2 vCorner;
out vec3 vColor;

void main() {
  float speed = 0.45 + aLeaf.w * 0.5;
  float fall = fract(aLeaf.y - uTime * speed * 0.12);
  float swing = uTime * (1.2 + aLeaf.x) + aLeaf.w * 30.0;
  vec3 point = vec3(
    mod(aLeaf.x * 30.0 - uDrive + sin(swing) * 0.6, 30.0) - 15.0,
    fall * 8.5,
    aLeaf.z * 13.0 - 7.0 + cos(swing * 0.8) * 0.4
  );
  vec2 leaf = rolled(aCorner * vec2(0.095, 0.05 * abs(cos(swing * 1.7)) + 0.012), swing);
  vCorner = aCorner;
  vColor = mix(vec3(0.62, 0.33, 0.07), vec3(0.50, 0.11, 0.05), aLeaf.w) * (0.5 + 0.6 * aLeaf.x);
  gl_Position = facing(point * METRE, leaf * METRE);
}`;

export const LEAF_FRAGMENT = `${FRAGMENT_HEAD}
in vec2 vCorner;
in vec3 vColor;

void main() {
  float alpha = smoothstep(1.0, 0.75, length(vCorner)) * uPresence;
  outColor = vec4(vColor * alpha, alpha);
}`;
