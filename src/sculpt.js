/* Sculpting tools: smooth tapered shapes, painted per vertex and merged into
   single meshes, so a whole creature costs only a handful of draw calls. */
import {
  BackSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DataTexture, ExtrudeGeometry, Group,
  IcosahedronGeometry, Matrix4, Mesh, MeshToonMaterial, NearestFilter, Raycaster, RedFormat, ShaderMaterial,
  Shape, SphereGeometry, Vector3, DoubleSide,
} from "three";

export const V = (x, y, z) => new Vector3(x, y, z);
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) { return () => ((seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296; }

/* ---------- materials ---------- */
const ramp = new DataTexture(new Uint8Array([70, 95, 165, 225, 255]), 5, 1, RedFormat);
ramp.minFilter = ramp.magFilter = NearestFilter; ramp.needsUpdate = true;

export function toon(rim = "#8fe9ff", strength = .55) {
  const m = new MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
  const u = m.userData.u = { uRim: { value: new Color(rim) }, uRimK: { value: strength }, uFlash: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = "attribute float glow; varying float vGlow;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vGlow = glow;");
    s.fragmentShader = "varying float vGlow; uniform vec3 uRim; uniform float uRimK, uFlash;\n" + s.fragmentShader
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vGlow;")
      .replace("#include <opaque_fragment>", `float fr = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 3.);
        outgoingLight += uRim * smoothstep(.25, .6, fr) * uRimK; outgoingLight = mix(outgoingLight, vec3(1.), uFlash);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "creature";
  return m;
}
export const outline = new ShaderMaterial({
  side: BackSide,
  vertexShader: "attribute vec3 soft; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + soft * .026, 1.); }",
  fragmentShader: "void main(){ gl_FragColor = vec4(.012, .024, .04, 1.); }",
});

/* ---------- shapes ---------- */
const X = V(1, 0, 0);
function spline(a, t) {
  const n = a.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i;
  const p = k => a[clamp(k, 0, n)], [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  return Math.max(.002, .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3));
}
/* A tube along points whose radius changes at each point. */
export function sweep(pts, radii, { segs = 24, ring = 12, sx = 1, sy = 1, side = X } = {}) {
  const c = new CatmullRomCurve3(pts), pos = [], idx = [];
  const T = V(), N = V(), B = V(), P = V(), a = V(), b = V();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, r = spline(radii, t);
    c.getPoint(t, P); c.getPoint(Math.max(0, t - .01), a); c.getPoint(Math.min(1, t + .01), b);
    T.subVectors(b, a).normalize(); N.crossVectors(T, side).normalize(); B.crossVectors(N, T);
    for (let j = 0; j < ring; j++) {
      const w = j / ring * Math.PI * 2, x = Math.cos(w) * r * sx, y = Math.sin(w) * r * sy;
      pos.push(P.x + B.x * x + N.x * y, P.y + B.y * x + N.y * y, P.z + B.z * x + N.z * y);
      if (i < segs) { const k = i * ring + j, l = i * ring + (j + 1) % ring; idx.push(k, l, k + ring, l, l + ring, k + ring); }
    }
  }
  const s = pos.length / 3; // close both ends
  c.getPoint(0, P); pos.push(P.x, P.y, P.z); c.getPoint(1, P); pos.push(P.x, P.y, P.z);
  for (let j = 0; j < ring; j++) { const l = (j + 1) % ring, e = segs * ring; idx.push(s, l, j, s + 1, e + j, e + l); }
  return outward(pos, idx);
}
function outward(pos, idx) {
  let vol = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    vol += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
  }
  if (vol < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export const spike = (pts, r, o = {}) => sweep(pts, pts.map((_, i) => r * (1 - i / (pts.length - 1)) ** .8), { segs: 12, ring: 8, ...o });
export const ball = (x, y, z, r, sx = 1, sy = 1, sz = 1, d = 20) => new SphereGeometry(r, d, d * .7 | 0).scale(sx, sy, sz).translate(x, y, z);
/* A long gem from a to b. */
export function shard(a, b, r, sides = 5) {
  return sweep([a, a.clone().lerp(b, .18), a.clone().lerp(b, .72), b], [r * .55, r, r * .8, .002], { segs: 3, ring: sides, side: Math.abs(b.clone().sub(a).normalize().x) > .9 ? V(0, 0, 1) : X });
}
export function stone(x, y, z, r, seed = 1, sx = 1, sy = 1, sz = 1) {
  const g = new IcosahedronGeometry(1, 1), p = g.attributes.position, seen = {}, R = rng(seed);
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map(n => n.toFixed(3)).join(), f = seen[k] ??= .84 + R() * .3;
    p.setXYZ(i, p.getX(i) * f * r * sx + x, p.getY(i) * f * r * sy + y, p.getZ(i) * f * r * sz + z);
  }
  return g;
}
/* A flat plate cut from an outline, for fins, blades and wings. */
export function plate(points, depth = .06, bevel = .03) {
  const s = new Shape(); points.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -depth / 2);
}

/* ---------- painting and merging ---------- */
export class Clay {
  constructor() { this.bits = []; }
  /* paint: a colour, or (position, normal, colour) => glow */
  add(geo, paint, { glow = 0, flat = false, mirror = false, at } = {}) {
    if (at) geo.applyMatrix4(at);
    this.bits.push({ geo, paint, glow, flat });
    if (mirror) {
      const g = geo.clone().applyMatrix4(new Matrix4().makeScale(-1, 1, 1)), n = g.attributes.position.count;
      const src = g.index ? [...g.index.array] : Array.from({ length: n }, (_, i) => i);
      for (let i = 0; i < src.length; i += 3) [src[i], src[i + 1]] = [src[i + 1], src[i]];
      g.setIndex(src); this.bits.push({ geo: g, paint, glow, flat });
    }
    return this;
  }
  geometry() {
    const P = [], N = [], C = [], G = [], S = [], I = []; let base = 0;
    const p = V(), n = V(), c = new Color();
    for (let { geo, paint, glow, flat } of this.bits) {
      if (flat && geo.index) geo = geo.toNonIndexed();
      if (flat) geo.computeVertexNormals();
      const pa = geo.attributes.position, na = geo.attributes.normal, soft = {}, key = [];
      for (let i = 0; i < pa.count; i++) {
        p.fromBufferAttribute(pa, i); n.fromBufferAttribute(na, i);
        const k = key[i] = `${p.x * 500 | 0},${p.y * 500 | 0},${p.z * 500 | 0}`; (soft[k] ??= V()).add(n);
        let g = glow;
        if (typeof paint === "function") g = paint(p, n, c) || glow; else c.set(paint);
        P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); G.push(g);
      }
      Object.values(soft).forEach(v => v.normalize());
      for (let i = 0; i < pa.count; i++) { const s = soft[key[i]]; S.push(s.x, s.y, s.z); }
      if (geo.index) for (const i of geo.index.array) I.push(i + base); else for (let i = 0; i < pa.count; i++) I.push(i + base);
      base += pa.count;
    }
    const g = new BufferGeometry();
    for (const [k, a, s] of [["position", P, 3], ["normal", N, 3], ["color", C, 3], ["glow", G, 1], ["soft", S, 3]]) g.setAttribute(k, new BufferAttribute(new Float32Array(a), s));
    g.setIndex(I); return g;
  }
  mesh(mat, lined = true) {
    const g = this.geometry(), m = new Group(); m.add(new Mesh(g, mat)); if (lined) m.add(new Mesh(g, outline)); return m;
  }
}
/* Finds where a shape's surface is, so faces sit on it properly. */
export function surface(geo) {
  const m = new Mesh(geo, new MeshToonMaterial({ side: DoubleSide })), ray = new Raycaster();
  return (x, y, lift = 0) => { ray.set(V(x, y, 9), V(0, 0, -1)); const h = ray.intersectObject(m)[0]; return V(x, y, (h ? h.point.z : 0) + lift); };
}
