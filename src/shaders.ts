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
    return (uv - 0.5) * scale * .72 + .5;
  }
  void main() {
    vec2 uv = vUv;
    vec2 p = cover(uv);
    float windowLight = 1.0 - smoothstep(.05, .92, p.x + .18 * (1.0 - p.y));
    vec3 color = mix(vec3(.018, .064, .044), vec3(.77, .80, .65), windowLight);
    float haze = exp(-length((p - vec2(.20,.68)) * vec2(2.2,1.4)) * 2.3);
    color += haze * vec3(.20,.19,.12);
    vec4 farLeaves = texture2D(uFar, p + uView * .018);
    color = mix(color, farLeaves.rgb * vec3(.63,.74,.58), farLeaves.a * .72);
    vec4 nearLeaves = texture2D(uNear, p + uView * .035);
    color = mix(color, nearLeaves.rgb * vec3(.80,.92,.68), nearLeaves.a * .92);
    color += vec3(.065,.085,.025) * exp(-length((p - vec2(.40,.25)) * vec2(3.,2.)) * 2.);
    // Authored layer distances: distant window, far vines, near leaves.
    float depth = mix(.95, .72, farLeaves.a * .72);
    depth = mix(depth, .20, nearLeaves.a * .92);
    gl_FragColor = vec4(color, depth);
  }
`;

/** Static, embossed surface. Rendered only on creation/resize, never animated. */
export const normalField = /* glsl */ `
  varying vec2 vUv;
  uniform float uAspect;
  vec2 hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f*f*(3.-2.*f);
    return mix(mix(hash(i).x,hash(i+vec2(1,0)).x,u.x),
      mix(hash(i+vec2(0,1)).x,hash(i+1.).x,u.x),u.y);
  }
  float pebble(vec2 p) {
    vec2 cell = floor(p), local = fract(p);
    float distance = 2.;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 neighbor = vec2(float(x),float(y));
        vec2 delta = neighbor + .15 + .7 * hash(cell+neighbor) - local;
        float candidate = dot(delta,delta);
        // Polynomial smooth minimum rounds the Voronoi borders.
        float h = max(.18 - abs(distance-candidate),0.)/.18;
        distance = min(distance,candidate) - h*h*.045;
      }
    }
    return distance;
  }
  float heightAt(vec2 p) {
    vec2 warp = vec2(noise(p*23.), noise(p*23.+9.7))-.5;
    vec2 q = p + warp*.009;
    vec2 rotated = mat2(.8,-.6,.6,.8) * q;
    return pebble(rotated*210.)*.25 + noise(q*320.)*.48 + noise(rotated*540.)*.27;
  }
  void main() {
    vec2 p = (vUv-.5)*vec2(uAspect,1.);
    float e = .0007;
    vec2 slope = vec2(heightAt(p+vec2(e,0.))-heightAt(p-vec2(e,0.)),
      heightAt(p+vec2(0.,e))-heightAt(p-vec2(0.,e)));
    vec3 normal = normalize(vec3(-slope*.58,1.));
    gl_FragColor = vec4(normal*.5+.5,1.);
  }
`;

/** Five bilinear taps approximate a nine-tap separable Gaussian filter. */
export const blur = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uSource;
  uniform vec2 uStep;
  void main() {
    vec4 sum = texture2D(uSource,vUv)*.2270270270;
    sum += texture2D(uSource,vUv+uStep*1.3846153846)*.3162162162;
    sum += texture2D(uSource,vUv-uStep*1.3846153846)*.3162162162;
    sum += texture2D(uSource,vUv+uStep*3.2307692308)*.0702702703;
    sum += texture2D(uSource,vUv-uStep*3.2307692308)*.0702702703;
    gl_FragColor = sum;
  }
`;

export const glass = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uBackground;
  uniform sampler2D uBlur1;
  uniform sampler2D uBlur2;
  uniform sampler2D uBlur3;
  uniform sampler2D uNormal;
  uniform vec2 uResolution;
  uniform vec2 uView;
  uniform float uRoughness;
  uniform float uRefraction;
  const float PI = 3.14159265359;

  vec3 sampleGlass(vec2 uv, float level) {
    uv = clamp(uv,vec2(.002),vec2(.998));
    // Explicit samplers keep this portable across WebGL drivers.
    if (level < 1.) return mix(texture2D(uBackground,uv).rgb,texture2D(uBlur1,uv).rgb,level);
    if (level < 2.) return mix(texture2D(uBlur1,uv).rgb,texture2D(uBlur2,uv).rgb,level-1.);
    return mix(texture2D(uBlur2,uv).rgb,texture2D(uBlur3,uv).rgb,level-2.);
  }
  float distributionGGX(float ndh, float roughness) {
    float a = roughness*roughness;
    float a2 = a*a;
    float denominator = ndh*ndh*(a2-1.)+1.;
    return a2 / max(PI*denominator*denominator,.00001);
  }
  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x/uResolution.y;
    vec2 metric = vec2(aspect,1.);
    vec2 p = (uv-.5)*metric;
    vec3 N = normalize(texture2D(uNormal,uv).rgb*2.-1.);
    vec2 offset = N.xy * .027 * uRefraction / metric;
    vec2 refracted = clamp(uv+offset,vec2(.002),vec2(.998));
    float distance = texture2D(uBackground,refracted).a;
    float level = clamp(uRoughness*(.4 + 2.9*pow(distance,.72)),0.,3.);
    // Chromatic separation stays subtle and follows the same surface normal.
    vec3 transmitted = vec3(sampleGlass(uv+offset*1.025,level).r,
      sampleGlass(refracted,level).g,sampleGlass(uv+offset*.975,level).b);

    // The embedded mesh lies closer than the foliage, so its bend is smaller.
    vec2 wirePosition = (p + N.xy*.006*uRefraction + uView*.0015)*106.;
    vec2 cell = abs(fract(wirePosition-.5)-.5);
    vec2 aa = max(fwidth(wirePosition),vec2(.001));
    vec2 wire = 1. - smoothstep(vec2(.025)-aa*.5,vec2(.025)+aa*.5,cell);
    float mesh = max(wire.x,wire.y);
    vec3 wireColor = vec3(.12,.17,.11);
    transmitted = mix(transmitted,wireColor,mesh*.27);

    vec3 V = normalize(vec3(uView*.45,1.5));
    vec3 L = normalize(vec3(vec2(-.46,.39)+uView*vec2(.30,.16)-p,.85));
    vec3 H = normalize(L+V);
    float ndh = clamp(dot(N,H),0.,1.);
    float ndl = clamp(dot(N,L),0.,1.);
    float fresnel = .045 + .955*pow(1.-clamp(dot(V,H),0.,1.),5.);
    float broad = distributionGGX(ndh,.43+uRoughness*.12);
    float sharp = distributionGGX(ndh,.34+uRoughness*.10);
    float specular = min((broad*.96+sharp*.04)*fresnel*ndl*1.15,1.0);
    vec3 color = transmitted*(1.-fresnel) + vec3(.92,.95,.87)*specular;
    float edge = 1.-smoothstep(.32,.90,length((uv-.5)*vec2(1.,.85)));
    color *= .86+.14*edge;
    gl_FragColor = vec4(clamp(color,0.,1.),1.);
  }
`;
