import { T, V, pi, tau, s, c } from "./forms.js";
const ease = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const bell = (x) => Math.exp(-x * x);
const partAt = (arc) => -0.567 + 0.089 * ease(0.33, 1.96, arc);
const split = (lat, arc) => lat - partAt(arc);

// Continuous hairline around the temples, ear rims and nape.
function hairline(angle) {
  const a = Math.acos(c(angle));
  return (
    0.331 +
    0.023 * ease(0.05, 0.41, a) -
    0.207 * ease(0.48, 0.88, a) -
    0.594 * ease(0.975, 1.215, a) -
    0.05 * ease(1.215, 1.335, a) +
    0.159 * ease(1.337, 1.545, a) -
    0.53 * ease(1.76, 2.26, a) -
    0.068 * ease(2.26, 3, a) +
    0.006 * s(angle * 12)
  );
}

// Coordinates follow the barber's part from the forehead toward the crown.
// Positive latitudes sweep across the top. The short side hugs the temple.
function shape(nx, ny, nz, root) {
  const lat = Math.asin(T.MathUtils.clamp(nx, -1, 1));
  const arc = Math.atan2(ny, nz);
  const part = split(lat, arc);
  const top = ease(0.2, 0.67, ny);
  const front = ease(-0.62, 0.47, nz);
  const long = ease(-0.04, 0.102, part);
  const crest = bell((arc - 0.755) / 0.51) * bell((lat - 0.08) / 0.88);
  const channel =
    bell(part / 0.044) * ease(0.26, 0.47, arc) * (1 - ease(1.58, 2.19, arc));
  const ridge =
    0.016 * bell((part + 0.092) / 0.059) + 0.039 * bell((part - 0.097) / 0.089);
  const lift =
    (0.019 + 0.097 * long * crest + 0.041 * long + ridge - 0.04 * channel) *
    front *
    ease(0.18, 0.5, ny);
  const side = ease(0.57, 0.966, Math.abs(nx));
  const back = ease(0.31, 0.96, -nz);
  const tuck = 0.11 * (1 - ease(0, 0.112, root));
  const trim =
    0.029 * side * (1 - ease(0.14, 0.6, ny)) +
    0.033 * back * (1 - ease(-0.57, 0.24, ny));
  const x = 0.829 * nx * (1 - trim - tuck) + 0.034 * top * long * front;
  const y = ny * (ny < 0 ? 1.13 : 0.938) + lift - tuck * Math.max(ny, 0);
  const z = nz * (1.008 - trim - 0.072 * ease(0, 0.6, -ny) - tuck) + 0.3 * lift;
  return V(x, y, z);
}
function shell(a, e) {
  const r = c(e);
  return shape(r * s(a), s(e), r * c(a), e - Math.asin(hairline(a) / 1.13));
}
function comb(lat, arc) {
  const x = s(lat),
    y = c(lat) * s(arc),
    z = c(lat) * c(arc);
  const root = Math.asin(y) - Math.asin(hairline(Math.atan2(x, z)) / 1.13);
  return shape(x, y, z, root);
}

export function groomHair(head) {
  const pos = [],
    idx = [],
    tone = [];
  const add = (p, strength) => {
    pos.push(p.x, p.y, p.z);
    tone.push(strength);
    return tone.length - 1;
  };
  // This closed crown remains under the finer combed fibres at all angles.
  const cols = 176,
    rows = 63;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = (tau * i) / cols,
        start = Math.asin(hairline(a) / 1.13);
      const k = add(shell(a, start + ((pi / 2 - start) * j) / rows), 0.86);
      if (j) {
        const n = i === cols - 1 ? k + 1 - cols : k + 1;
        idx.push(k - cols, n - cols, k, k, n - cols, n);
      }
    }
  }
  const top = add(shell(0, pi / 2), 0.86);
  for (let i = 0; i < cols; i++)
    idx.push(top - cols + i, top - cols + ((i + 1) % cols), top);

  let seed = 41277;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function strand(path, width, depth, tint, segments) {
    const points = Array.from({ length: segments + 1 }, (_, i) =>
      path(i / segments),
    );
    for (let j = 0; j <= segments; j++) {
      const t = j / segments;
      const p = points[j];
      const up = V(p.x * 1.21, p.y, p.z * 0.9).normalize();
      const tangent = points[Math.min(j + 1, segments)]
        .clone()
        .sub(points[Math.max(0, j - 1)]);
      const side = tangent.cross(up).normalize();
      const f = Math.pow(s(pi * t), 0.63);
      const w = width * f;
      const center = p.clone().addScaledVector(up, (depth + 0.014) * f - 0.014);
      const k = add(center.clone().addScaledVector(side, -w), tint * 0.68);
      add(center.clone().addScaledVector(up, 0.32 * w), tint * 1.15);
      add(center.clone().addScaledVector(side, w), tint * 0.76);
      if (j)
        for (let l = k; l < k + 2; l++)
          idx.push(l - 3, l, l + 1, l - 3, l + 1, l - 2);
    }
  }
  // Neat, overlapping waves fan out from the part. Keep the forehead open.
  for (let i = 0; i < 492; i++) {
    const u = rand(),
      a = 0.294 + 1.6 * u;
    const short = i % 3 === 0;
    const fine = i % 5 < 2;
    const len = (short ? 0.67 : 1.49) * (0.83 + 0.21 * rand());
    const band = 1 - ease(0.5, 1.62, a);
    const phase = rand() * tau;
    const height =
      (short ? 0.012 : 0.021 + 0.041 * band) * (0.54 + 0.46 * rand());
    const tint = 0.69 + 0.65 * rand();
    const width = fine ? 0.0035 : 0.014 + 0.018 * rand();
    strand(
      (t) => {
        const f = s(t * pi);
        const arc =
          a +
          (short ? 0.53 : 0.66) * t +
          (short ? 0.11 : 0.062) * f +
          0.008 * s(phase + 5 * t);
        const lat =
          partAt(a) +
          (short ? -1 : 1) * (0.029 + t * len + 0.01 * s(phase + t * 4));
        return comb(lat, arc);
      },
      width,
      height,
      tint,
      short ? 13 : 20,
    );
  }
  // Brush the forelock up and away from the part, in small tapered bundles.
  for (let i = 0; i < 32; i++) {
    const base = -0.485 + i * 0.032;
    const start = 0.31 + 0.048 * rand();
    const depth = 0.032 + rand() * 0.037;
    const wave = 0.035 * s(i * 1.32);
    for (let j = 0; j < 6; j++) {
      const root = base + 0.035 * rand();
      const a = start + 0.041 * rand();
      const len = 0.67 + 0.17 * rand();
      const height = depth + 0.013 * rand();
      strand(
        (t) => {
          const bend = s(pi * t);
          const arc = a + len * t + (0.062 + wave) * bend;
          const lat =
            root + (0.69 - 0.45 * root) * t + (0.014 + 0.5 * wave) * bend;
          return comb(lat, arc);
        },
        j === 0 ? 0.024 : 0.003 + 0.006 * rand(),
        height,
        0.79 + rand() * 0.85,
        16,
      );
    }
  }
  // Short strokes behind each temple lie back toward the collar.
  for (let i = 0; i < 510; i++) {
    const d = i % 2 === 0 ? 1 : -1;
    const a = 0.76 + rand() * 2.31;
    const min = Math.asin(hairline(a) / 1.13);
    const start = min + 0.032 + rand() * (0.81 - min);
    const span = 0.205 + 0.417 * rand();
    const length = 0.119 + 0.185 * rand();
    const side = ease(0.82, 1.4, a);
    strand(
      (t) => {
        const angle = a + span * t * (1 - ease(2.51, 3.15, a));
        const e = start + length * t * (0.52 + 0.6 * side);
        return shell(angle * d, e);
      },
      0.005 + 0.014 * rand(),
      0.006 + 0.014 * rand(),
      0.61 + rand() * 0.61,
      9,
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("tone", new T.Float32BufferAttribute(tone, 1));
  geo.setIndex(idx);
  const hair = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader: `
     attribute float tone; centroid varying float shade; centroid varying vec3 rest,dir,eye;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       eye=-p.xyz;
       rest=position;
       shade=tone;
       dir=normalMatrix*normalize(position*vec3(1.18,1.,.88));
       gl_Position=projectionMatrix*p;
     }`,
      fragmentShader: `
      centroid varying float shade; centroid varying vec3 rest,dir,eye;
      float line(float x){
        float w=fwidth(x);
        return sin(x)*(1.-smoothstep(.9,3.1,w));
      }
      void main(){
        vec3 n=normalize(dir),v=normalize(eye);
        float y=rest.y,z=rest.z,x=rest.x;
        float lat=asin(clamp(x/.837,-1.,1.));
        float arc=atan(y,z);
        float part=lat+.567-.089*smoothstep(.33,1.96,arc);
        float groove=exp(-pow(abs(part/.054),2.))*smoothstep(.27,.55,arc)*(1.-smoothstep(1.62,2.08,arc));
        float flow=arc-abs(part)*mix(.82,.445,smoothstep(-.05,.05,part))-.11*sin(abs(part)*2.4);
        float comb=y-.42*abs(x)+.54*z;
        float cap=smoothstep(.16,.56,y);
        float variation=(1.+.115*line(53.*flow)+.086*line(83.*flow))*(1.-.67*groove)*(1.+mix(.17*line(comb*169.)+.15*line(comb*372.),.145*line(flow*176.)+.23*line(flow*358.),cap));
        float rim=pow(1.-abs(dot(n,v)),3.);
        float band=pow(max(0.,dot(n,normalize(vec3(-.29,.85,.39)))),6.);
        float gloss=(.69+.31*cos(flow*12.))*band+.24*exp(-pow(abs((y-.58-.13*x)/.145),2.))*smoothstep(.46,.9,z);
        vec3 dye=vec3(.018,.013,.011)*(.49+.29*n.y+.31*max(n.z,0.));
        vec3 sheen=vec3(.056,.045,.035)*gloss+vec3(.057,.032,.013)*rim;
        gl_FragColor=vec4(min((dye+sheen)*variation*clamp(shade,.31,1.54),vec3(.091,.057,.036)),1.);
      }`,
    }),
  );
  hair.name = "Groom • formal side part";
  hair.castShadow = true;
  head.add(hair);
}
