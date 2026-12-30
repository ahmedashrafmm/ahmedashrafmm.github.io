/* Sculpting by melting: simple shapes are blended into one continuous skin, then
   meshed, painted and shaded per vertex. Eyes and mouths are drawn on that skin. */
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, ShaderMaterial, Vector2 } from "three";

/* Sculpting takes seconds, so the site plays back finished shapes instead (see slugs.js: bakery).
   next(make) returns the stored shape when there is one, and otherwise sculpts it. */
export const tape = { next: make => make() };

const { min, max, abs, hypot, sqrt, exp } = Math;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const ease = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { if (k <= 0) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * h * k / 6; };

/* ---- distance shapes: each returns (x, y, z) => distance ---- */
export const egg = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  x -= cx; y -= cy; z -= cz; const a = hypot(x / rx, y / ry, z / rz), b = hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return b < 1e-6 ? -min(rx, ry, rz) : a * (a - 1) / b;
};
/* a limb: [x, y, z, radius] points joined by tapering segments */
export const limb = (pts, k = .08) => {
  const seg = pts.slice(1).map((b, i) => { const a = pts[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return [a, d, d[0] ** 2 + d[1] ** 2 + d[2] ** 2, b[3] - a[3]]; });
  return (x, y, z) => { let r = 9; for (const [a, d, l, dr] of seg) { const px = x - a[0], py = y - a[1], pz = z - a[2], t = cl((px * d[0] + py * d[1] + pz * d[2]) / l); r = smin(r, hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - a[3] - dr * t, k); } return r; };
};
/* a blade: a flat outline with thickness, standing in its own plane */
export const blade = (poly, thick, { at = [0, 0, 0], rx = 0, ry = 0, rz = 0, round = .02 } = {}) => {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)], n = poly.length;
  const f = (x, y, z, out) => {
    x -= at[0]; y -= at[1]; z -= at[2]; let t = x * cy - z * sy; z = x * sy + z * cy; x = t; t = y * cx + z * sx; z = -y * sx + z * cx; y = t; t = x * cz + y * sz; y = -x * sz + y * cz; x = t;
    let d = 1e9, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const a = poly[i], b = poly[j], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1], h = cl((wx * ex + wy * ey) / (ex * ex + ey * ey));
      d = min(d, (wx - ex * h) ** 2 + (wy - ey * h) ** 2); const c1 = y >= a[1], c2 = y < b[1], c3 = ex * wy > ey * wx; if (c1 && c2 && c3 || !c1 && !c2 && !c3) s = -s;
    }
    d = s * sqrt(d); if (out) return d;
    const w = abs(z) - thick * cl(-d * 5 + .25), q = max(d, w); return (d > 0 && w > 0 ? hypot(d, w) : q) - round;
  };
  f.edge = (x, y, z) => f(x, y, z, true); return f;
};
/* a faceted crystal from a to b */
export const gem = (a, b, r, { n = 5, peak = .3 } = {}) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = hypot(...d), u = d.map(v => v / L), h = abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
  let v = [u[1] * h[2] - u[2] * h[1], u[2] * h[0] - u[0] * h[2], u[0] * h[1] - u[1] * h[0]]; const l = hypot(...v); v = v.map(q => q / l);
  const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], C = Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2 + .3), Math.sin(i / n * Math.PI * 2 + .3)]), p = peak * L;
  return (x, y, z) => {
    x -= a[0]; y -= a[1]; z -= a[2]; const t = x * u[0] + y * u[1] + z * u[2], s = cl(t, 0, L), far = hypot(x - u[0] * s, y - u[1] * s, z - u[2] * s) - r; if (far > .15) return far;
    const X = x * v[0] + y * v[1] + z * v[2], Y = x * w[0] + y * w[1] + z * w[2]; let q = -9; for (const [c, e] of C) q = max(q, X * c + Y * e);
    return max((q - r * (t < p ? .5 + .5 * t / p : 1 - (t - p) / (L - p))) * .93, -t);
  };
};
/* a flattened egg that can be tilted, for ears; .local gives coordinates inside it */
export const leaf = (at, [rx, ry, rz], [ax = 0, ay = 0, az = 0] = []) => {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(ax), Math.sin(ax), Math.cos(ay), Math.sin(ay), Math.cos(az), Math.sin(az)], e = egg(0, ry * .9, 0, rx, ry, rz);
  const local = (x, y, z) => { x -= at[0]; y -= at[1]; z -= at[2]; let t = x * cz + y * sz; y = -x * sz + y * cz; x = t; t = y * cx + z * sx; z = -y * sx + z * cx; y = t; t = x * cy - z * sy; z = x * sy + z * cy; return [t, y, z]; };
  const f = (x, y, z) => e(...local(x, y, z)); f.local = (x, y, z) => local(abs(x), y, z); return f;
};
export const both = f => { const g = (x, y, z) => f(abs(x), y, z); if (f.edge) g.edge = (x, y, z) => f.edge(abs(x), y, z); return g; };

/* evens out a shape whose edge bends sharply, so it meshes cleanly */
export const tidy = f => (x, y, z) => { const e = .006, v = f(x, y, z), g = hypot(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)) / (2 * e); return v / max(1, g); };

/* parts: { d, c: colour or (x,y,z,colour)=>glow, k: how softly it melts in, line: inked join, cut: carve instead } */
export class Melt {
  constructor(parts) { this.parts = parts; }
  d(x, y, z) { let r = 9; for (const q of this.parts) { const v = q.d(x, y, z); r = q.cut ? -smin(-r, v, q.k ?? .03) : smin(r, v, q.k ?? .1); } return r; }
  normal(x, y, z, o) { const e = .004; o[0] = this.d(x + e, y, z) - this.d(x - e, y, z); o[1] = this.d(x, y + e, z) - this.d(x, y - e, z); o[2] = this.d(x, y, z + e) - this.d(x, y, z - e); const l = hypot(...o) || 1; o[0] /= l; o[1] /= l; o[2] /= l; return o; }
  /* paints one point: parts blend where they meet, corners darken; returns how much it glows */
  shade(x, y, z, o, sum, dark, sharp = 1) {
    const c = this.tint ??= new Color(), ink = this.ink ??= new Color("#0b1024"); let w = 0, g = 0, line = 0; sum.setRGB(0, 0, 0); const raw = this.parts.map(q => q.d(x, y, z)), solid = raw.reduce((r, v, j) => this.parts[j].cut ? r : smin(r, v, this.parts[j].k ?? .1), 9), carved = solid < -.016 ? raw.findIndex((v, j) => this.parts[j].cut && abs(v) < .03) : -1, near = raw.map((v, j) => carved >= 0 ? (j === carved ? 0 : 9) : this.parts[j].cut ? 9 : abs(v)), best = min(...near);
    this.parts.forEach((q, j) => {
      const e = exp(-(near[j] - best) / ((q.soft ?? .008) * sharp)); if (e < .02) return;
      let gl = q.glow || 0; if (typeof q.c === "function") gl = q.c(x, y, z, c, o) || gl; else c.set(q.c);
      w += e; g += gl * e; sum.r += c.r * e; sum.g += c.g * e; sum.b += c.b * e;
      if (q.line && near[j] > best + .001) line = max(line, 1 - ease(.012, .03, near[j] - best));
    });
    sum.multiplyScalar(1 / w); g /= w;
    const ao = cl(this.d(x + o[0] * .1, y + o[1] * .1, z + o[2] * .1) / .1) * .55 + cl(this.d(x + o[0] * .34, y + o[1] * .34, z + o[2] * .34) / .34) * .45;
    c.copy(sum).multiply(dark).lerp(sum, .25); sum.lerp(c, (1 - ao) * .82 * (1 - cl(g)));
    if (line) sum.lerp(ink, line * .8);
    return g;
  }
  /* where the skin is when looking from the front */
  front(x, y, from = 3) { let z = from; for (let i = 0; i < 90; i++) { const d = this.d(x, y, z); if (d < .001) return z; z -= d * .7; if (z < -3) break; } return null; }
  mesh(lo, hi, cell, shade) { return tape.next(() => this.sculpt(lo, hi, cell, shade), "mesh"); }
  sculpt([x0, y0, z0], [x1, y1, z1], cell, shade = "#241a4a") {
    const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1, F = new Float32Array(nx * ny * nz).fill(9), B = 5, at = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { // skip empty blocks
      const h = B / 2 * cell; const c = this.d(x0 + i * cell + h, y0 + j * cell + h, z0 + k * cell + h);
      const far = abs(c) > B * cell * 1.35;
      for (let c2 = k; c2 < min(nz, k + B); c2++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++) F[at(a, b, c2)] = far ? c : this.d(x0 + a * cell, y0 + b * cell, z0 + c2 * cell);
    }
    const id = new Int32Array(F.length).fill(-1), P = [], I = [];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0, sx = 0, sy = 0, sz = 0, n = 0; const v = [];
      for (let c = 0; c < 8; c++) { v[c] = F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; }
      if (!m || m === 255) continue;
      for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) if (!(c & b) && (v[c] < 0) !== (v[c | b] < 0)) { const t = v[c] / (v[c] - v[c | b]); sx += (c & 1) + (b === 1 ? t : 0); sy += (c >> 1 & 1) + (b === 2 ? t : 0); sz += (c >> 2) + (b === 4 ? t : 0); n++; }
      id[at(i, j, k)] = P.length / 3; P.push(x0 + (i + sx / n) * cell, y0 + (j + sy / n) * cell, z0 + (k + sz / n) * cell);
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const a = F[at(i, j, k)] < 0, q = (p, r, s, t, f) => { const [A, C, D, E] = [id[p], id[r], id[s], id[t]]; if (A < 0 || C < 0 || D < 0 || E < 0) return; f ? I.push(A, C, D, A, D, E) : I.push(A, D, C, A, E, D); };
      if (a !== F[at(i + 1, j, k)] < 0) q(at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k), a);
      if (a !== F[at(i, j + 1, k)] < 0) q(at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1), a);
      if (a !== F[at(i, j, k + 1)] < 0) q(at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k), a);
    }
    const n = P.length / 3, N = new Float32Array(n * 3), C = new Float32Array(n * 3), G = new Float32Array(n), o = [0, 0, 0], sum = new Color(), dark = new Color(shade);
    for (let i = 0; i < n; i++) {
      let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      for (let r = 0; r < 2; r++) { const d = cl(this.d(x, y, z), -cell, cell); this.normal(x, y, z, o); x -= o[0] * d * .9; y -= o[1] * d * .9; z -= o[2] * d * .9; }
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; this.normal(x, y, z, o); N.set(o, i * 3);
      const g = this.shade(x, y, z, o, sum, dark);
      C.set([sum.r, sum.g, sum.b], i * 3); G[i] = g;
    }
    const geo = new BufferGeometry(); for (const [k, a, s] of [["position", new Float32Array(P), 3], ["normal", N, 3], ["color", C, 3], ["glow", G, 1]]) geo.setAttribute(k, new BufferAttribute(a, s)); geo.setIndex(I); return geo;
  }
}

/* soft painted skin: gentle light falloff, coloured rim, no hard bands */
export function skinMat(rim, strength = .5) {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: .52, metalness: 0 }), u = m.userData.u = { uRim: { value: new Color(rim) }, uRimK: { value: strength }, uFlash: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = "attribute float glow; varying float vGlow;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vGlow = glow;");
    s.fragmentShader = "varying float vGlow; uniform vec3 uRim; uniform float uRimK, uFlash;\n" + s.fragmentShader
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * (vGlow + .24);")
      .replace("#include <opaque_fragment>", `float fr = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 2.6);
        outgoingLight += uRim * fr * uRimK; outgoingLight = mix(outgoingLight, vec3(1.), uFlash);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "skin"; return m;
}
const inkMat = new ShaderMaterial({ side: BackSide, vertexShader: "void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); p.xyz += n * .0016 * -p.z; gl_Position = projectionMatrix * p; }", fragmentShader: "void main(){ gl_FragColor = vec4(.018, .02, .05, 1.); }" });
export function inked(geo, mat) { const g = new Group(); g.add(new Mesh(geo, mat), new Mesh(geo, inkMat)); return g; }

/* a drawing that hugs the skin: paint(uv) in GLSL, uv runs -1..1 */
export function decal(melt, cx, cy, w, h, rot, paint, uniforms = {}, from = 3, mirror = false) {
  const n = 16, c = Math.cos(rot), s = Math.sin(rot), U = [], I = [], g = tape.next(() => {
    const P = [], g = new BufferGeometry();
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const a = (i / n * 2 - 1) * w * (mirror ? -1 : 1), b = (j / n * 2 - 1) * h, x = cx + a * c - b * s, y = cy + a * s + b * c, z = melt.front(x, y, from) ?? 0, o = melt.normal(x, y, z, [0, 0, 0]);
      P.push(x + o[0] * .014, y + o[1] * .014, z + o[2] * .014 + .005);
    }
    g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); return g;
  }, "patch");
  if (!g.index) {
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      U.push(i / n * 2 - 1, j / n * 2 - 1); if (i === n || j === n) continue;
      const k = j * (n + 1) + i; mirror ? I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2) : I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
    }
    g.setAttribute("uv", new BufferAttribute(new Float32Array(U), 2)); g.setIndex(I);
  }
  return new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms, vertexShader: "varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec2 q; float aa(float d){ float w = fwidth(d) * .8; return 1. - smoothstep(-w, w, d); }\n" + paint }));
}
/* a hooded, angular eye: the outer corner is u = 1, the heavy lid is at the top */
export const EYE = `uniform vec3 iris; uniform vec2 look; uniform float shut, flash; void main(){
  float u = q.x, top = mix(.62, .2, smoothstep(-.9, 1., -u)) * (1. - pow(abs(u), 3.4)), bot = -.78 * pow(max(0., 1. - pow(abs(u * .96 + .02), 2.3)), .62);
  top = mix(top, bot + .05, shut); float d = max(q.y - top, bot - q.y), ax = abs(u) - .96; d = max(d, ax);
  vec3 c = mix(vec3(.80, .86, .95), vec3(1., .995, .96), smoothstep(.35, -.35, q.y - top + .45));
  vec2 p = (q - vec2(-.1, -.14) - look * vec2(.2, .12)) * vec2(1., .92); float r = length(p * vec2(1.02, .9));
  c = mix(c, iris * .32, aa(r - .5)); c = mix(c, mix(iris * 1.25, iris * .62, smoothstep(-.35, .35, p.y)), aa(r - .435)); c = mix(c, vec3(.015, .02, .05), aa(length(p * vec2(1.35, .95)) - .235));
  c = mix(c, vec3(1.), aa(length(p - vec2(.13, .17)) - .1)); c = mix(c, c * .45, smoothstep(.2, .0, top - q.y));
  float line = aa(d - .085 - .09 * smoothstep(.0, .3, q.y - top + .12)); c = mix(vec3(.02, .022, .055), c, aa(d)); gl_FragColor = vec4(mix(c, vec3(1.), flash), line); }`;
/* a big glossy eye: black, ringed in red, with a white reflection */
export const GLOSSY = `uniform vec3 iris; uniform vec2 look; uniform float shut, flash; void main(){
  float u = q.x, top = mix(.86, .34, smoothstep(-.9, 1., -u)) * (1. - pow(abs(u), 3.)), bot = -.86 * pow(max(0., 1. - pow(abs(u), 2.4)), .6);
  top = mix(top, bot + .05, shut); float d = max(max(q.y - top, bot - q.y), abs(u) - .96);
  vec3 c = mix(vec3(.86, .88, .93), vec3(1.), smoothstep(.3, -.4, q.y - top + .4));
  vec2 p = q - vec2(-.16, -.08) - look * vec2(.16, .1); float r = length(p * vec2(1.04, .94));
  c = mix(c, vec3(.012, .01, .02), aa(r - .6)); c = mix(c, iris, aa(r - .555)); c = mix(c, vec3(.012, .01, .02), aa(r - .445));
  c = mix(c, vec3(1.), aa(length((p - vec2(.17, .2)) * vec2(1., .85)) - .125)); c = mix(c, vec3(.75), aa(length(p + vec2(.16, .22)) - .05));
  c = mix(vec3(.02, .015, .03), c, aa(d)); gl_FragColor = vec4(mix(c, vec3(1.), flash), aa(d - .075)); }`;
/* a lopsided grin showing a row of teeth */
export const GRIN = `uniform float flash; void main(){ float u = q.x, a = 1. - u * u; float mid = .5 * u * u + .22 * u - .18, hi = mid + .17 * a, lo = mid - .5 * a * (.75 + .4 * u);
  float d = max(q.y - hi, lo - q.y); d = max(d, abs(u) - .97); float t = abs(fract(u * 3.1 + .1) - .5) * 2.; float gum = hi - .1, tooth = max(q.y - gum + .02, (gum - .3 * a * (1.05 - .55 * t * t)) - q.y);
  vec3 c = vec3(.16, .02, .07); c = mix(c, vec3(1., .985, .93) * mix(.78, 1., smoothstep(gum - .3, gum, q.y)), aa(tooth)); c = mix(vec3(.02, .022, .055), c, aa(d + .03));
  gl_FragColor = vec4(mix(c, vec3(1.), flash), aa(d - .045)); }`;
/* a calm closed smile with one little fang */
export const SMILE = `uniform float flash; void main(){ float u = q.x, y = .62 * u * u * (1. - .18 * u) - .32, w = .1 * (1. - .55 * u * u); float d = max(abs(q.y - y) - w, abs(u) - .86);
  d = min(d, length((q - vec2(sign(u) * .86, .62 * .74 * (1. - .16 * sign(u)) - .32)) * vec2(1.35, .8)) - .085);
  float f = max(abs(u - .42) * 2.4 + (y - q.y) * .9 - .2, q.y - y); vec3 c = mix(vec3(.13, .02, .04), vec3(1., .98, .9), aa(f + .03)); gl_FragColor = vec4(mix(c, vec3(1.), flash), max(aa(d), aa(f - .05))); }`;
/* draws both eyes and, if asked, a mouth */
export function face(root, m, e, g, from) {
  const uniforms = { iris: { value: new Color(e.iris || "#ff9a1f") }, look: { value: new Vector2() }, shut: { value: 0 }, flash: { value: 0 } };
  for (const s of [-1, 1]) root.add(decal(m, s * e.x, e.y, e.w, e.h, s * e.tilt, e.art || EYE, uniforms, from, s < 0));
  if (g) root.add(decal(m, 0, g.y, g.w, g.h, 0, g.art || GRIN, uniforms, from));
  return { face: uniforms };
}


/* streaming energy behind a flying creature */
export function flame(a, b) {
  const g = new CylinderGeometry(.25, 1.25, 5.2, 28, 24, true).rotateX(-Math.PI / 2).translate(0, 0, -2.3);
  return new Mesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    uniforms: { t: { value: 0 }, k: { value: 1 }, a: { value: new Color(a) }, b: { value: new Color(b) } },
    vertexShader: `uniform float t; varying vec2 q; varying float e; varying vec3 w; void main(){ q = uv; vec3 p = position; float d = clamp((-p.z) / 4.9, 0., 1.);
      p.xy *= mix(.95, .28, d) + .16 * sin(d * 9. - t * 9. + uv.x * 18.); p.y += sin(d * 4. - t * 4.) * .3 * d;
      vec4 m = modelViewMatrix * vec4(p, 1.); e = d; w = normalize(normalMatrix * vec3(p.xy, .25));  gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float t, k; uniform vec3 a, b; varying vec2 q; varying float e; varying vec3 w;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
      void main(){ float s = q.x * 14.; s = min(s, 14. - s) ; float v = n(vec2(s, e * 5. + -t * 7.)) * .65 + n(vec2(s * 2.3, e * 11. - t * 12.)) * .35;
      float o = smoothstep(e * .85, e * .85 + .28, v) * (1. - e) * smoothstep(0., .1, e); gl_FragColor = vec4(mix(b, a, e * 1.5) * (1. + v), o * .8 * k * smoothstep(.02, .6, abs(normalize(w).z))); }`,
  }));
}

