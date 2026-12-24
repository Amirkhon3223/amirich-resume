export const CITY_VIEW = `
uniform vec3 uAim;
uniform vec2 uShot;
uniform float uRange;
uniform float uFocal;
uniform float uZoom;

vec4 cityView(vec3 point) {
  return shoot(point, uAim, uShot, uRange, uFocal);
}

vec4 facing(vec3 point, vec2 offset) {
  vec4 place = cityView(point);
  place.xy += offset * uScale * uFocal * 2.0 / uViewport;
  return place;
}
`;
