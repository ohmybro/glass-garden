export const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const background = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uFar;
  uniform sampler2D uNear;
  uniform vec2 uView;
  uniform float uAspect;
  vec2 cover(vec2 uv) {
    float imageAspect = 1600.0 / 1400.0;
    vec2 scale = vec2(min(1.0, uAspect / imageAspect), min(1.0, imageAspect / uAspect));
    return (uv - 0.5) * scale * .92 + .5;
  }
  void main() {
    vec2 uv = vUv;
    vec2 p = cover(uv);
    float windowLight = 1.0 - smoothstep(.05, .92, p.x + .18 * (1.0 - p.y));
    vec3 color = mix(vec3(.018, .064, .044), vec3(.77, .80, .65), windowLight);
    float haze = exp(-length((p - vec2(.20,.68)) * vec2(2.2,1.4)) * 2.3);
    color += haze * vec3(.20,.19,.12);
    vec4 farLeaves = texture2D(uFar, p + uView * .025);
    color = mix(color, farLeaves.rgb * vec3(.63,.74,.58), farLeaves.a * .72);
    vec4 nearLeaves = texture2D(uNear, p + uView * .055);
    color = mix(color, nearLeaves.rgb * vec3(.80,.92,.68), nearLeaves.a * .92);
    color += vec3(.065,.085,.025) * exp(-length((p - vec2(.40,.25)) * vec2(3.,2.)) * 2.);
    gl_FragColor = vec4(color, 1.0);
  }
`;

export const glass = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uBackground;
  uniform vec2 uResolution;
  uniform vec2 uView;
  uniform float uRoughness;
  uniform float uRefraction;

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f*f*(3.0-2.0*f);
    return mix(mix(hash22(i).x, hash22(i+vec2(1.,0.)).x,u.x),
      mix(hash22(i+vec2(0.,1.)).x,hash22(i+1.).x,u.x),u.y);
  }
  float heightAt(vec2 p) {
    return noise(p * 215.) * .58 + noise(p * 390.) * .28 + noise(p * 810.) * .14;
  }
  vec3 sampleGarden(vec2 uv) { return texture2D(uBackground, clamp(uv, .002, .998)).rgb; }
  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / uResolution.y;
    vec2 p = (uv - .5) * vec2(aspect, 1.);
    float e = .0007;
    vec2 gradient = vec2(heightAt(p+vec2(e,0.))-heightAt(p-vec2(e,0.)),
      heightAt(p+vec2(0.,e))-heightAt(p-vec2(0.,e)));
    vec2 normal = gradient * (1.1 + uRoughness * 1.5);
    vec2 bend = vec2(noise(p*19.),noise(p*19.+18.)) - .5;
    vec2 offset = (normal * .014 + bend * .012) * uRefraction;
    offset.x /= aspect;
    vec2 refracted = uv + offset;
    // Fixed-cost disk blur preserves recognizable foliage behind the glass.
    float radius = .0007 + uRoughness * .012;
    vec3 color = sampleGarden(refracted) * .20;
    for (int i = 0; i < 12; i++) {
      float angle = float(i) * 2.399963;
      float r = sqrt((float(i)+.5) / 12.0) * radius;
      color += sampleGarden(refracted + vec2(cos(angle)/aspect,sin(angle))*r) * (.8 / 12.);
    }
    vec2 lightPosition = vec2(-.30,.29) + uView * vec2(.31,.17);
    vec2 lightDelta = p - lightPosition;
    float broadLight = exp(-dot(lightDelta * vec2(1.5,1.2),lightDelta * vec2(1.5,1.2)) * 5.0);
    vec2 reflected = lightDelta + normal * .25;
    float highlight = exp(-dot(reflected * vec2(1.5,1.2),reflected * vec2(1.5,1.2)) * 8.0);
    float facets = dot(normal, normalize(vec2(-.5,.8)));
    color += vec3(.70,.72,.66) * highlight * .64;
    color += vec3(.22,.24,.20) * broadLight * facets;
    color += facets * .025;
    // Fine, antialiased wire mesh beneath the irregular glass surface.
    vec2 gridUv = (p + normal * .0008) * 106.;
    vec2 line = abs(fract(gridUv - .5) - .5) / max(fwidth(gridUv), vec2(.001));
    float grid = 1. - smoothstep(.0, .65, min(line.x, line.y));
    color = mix(color, color * .64 + vec3(.065,.075,.055), grid * .24);
    float edge = (1.0 - smoothstep(.32,.90,length((uv-.5)*vec2(1.,.85))));
    color *= .86 + .14 * edge;
    gl_FragColor = vec4(clamp(color,0.,1.), 1.0);
  }
`;
