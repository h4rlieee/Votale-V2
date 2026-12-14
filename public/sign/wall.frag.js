// The wall: for each pixel, walk towards the light and see whether a letter or a character is in the way.
export const VERTEX = `in vec3 position;
void main() { gl_Position = vec4(position.xy, 0., 1.); }`;

export const FRAGMENT = `precision highp float;
uniform sampler2D letters;
uniform sampler2D people; // the characters' outlines
uniform vec2 size;   // pixels
uniform vec2 light;  // pixels, from the top left
uniform float power; // 0 is off, 1 is on
out vec4 color;

const int STEPS = 40;
const float REACH = .24;  // letter depth compared with how far out the light hangs
const float STAND = .34;  // characters stand further from the wall, so their shadows sit further away

float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 towards = light - p;
  float g = grain(gl_FragCoord.xy);

  // Things further out along the ray blur more, so shadows soften as they get longer.
  float shadow = 0., person = 0.;
  for (int i = 0; i < STEPS; i++) {
    float s = (float(i) + g) / float(STEPS);
    float hit = textureLod(letters, (p + towards * REACH * s) / size, s * 4.5).r;
    shadow = max(shadow, smoothstep(.1, .85, hit) * (1. - .3 * s));
    vec2 q = (p + towards * mix(.12, STAND, s)) / size;
    float body = textureLod(people, vec2(q.x, 1. - q.y), 1.5 + s * 2.5).r;
    person = max(person, smoothstep(.1, .9, body) * (.85 - .25 * s));
  }

  float d = length(towards) / max(size.x, size.y);
  float lit = power / (1. + 7. * d * d);
  vec3 wall = mix(vec3(.30, .015, .045), vec3(.83, .07, .16), lit);
  vec3 dark = mix(vec3(.16, .008, .025), vec3(.29, .012, .04), lit);
  vec3 face = mix(vec3(.60, .36, .38), vec3(1., .975, .965), smoothstep(0., .75, lit));
  vec3 c = mix(wall, dark, max(shadow, person));
  // Shadows of characters also fall across the letters.
  c = mix(c, face * mix(vec3(1.), vec3(.62, .40, .42), person), textureLod(letters, p / size, 0.).r);
  color = vec4(c + (g - .5) / 128., 1.);
}`;
