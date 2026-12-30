/* Ferrok, Chronix, Sonara and Mirajinx, redesigned on one shared slug body. */
import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, TorusGeometry } from "three";
import { flame, EYE, GLOSSY, GRIN, Melt, SMILE, both, ease, egg, face, gem, inked, leaf, limb, skinMat, tidy } from "./melt.js";

const { abs, cos, hypot, max, sin, PI } = Math, K = h => new Color(h);
const shell = (base, thick, line) => (x, y, z) => { const a = base(x, y, z) - thick, b = line(x, y, z), h = max(.05 - abs(a - b), 0) / .05; return max(a, b) + h * h * h * .05 / 6; };
/* fades from one colour to another along a direction */
const fade = (a, b, f, g0 = 0, g1 = 0) => { a = K(a); b = K(b); return (x, y, z, c) => { const t = f(x, y, z); c.copy(a).lerp(b, t); return g0 + (g1 - g0) * t; }; };
const ice = (a, b, y0, y1, glow = .18) => fade(a, b, (x, y) => ease(y0, y1, y), glow * .5, glow);

/* shared skin: low to high colour, a ribbed belly, a coloured tail tip, then any markings */
function hideOf(o, fast) {
  const lo = K(o.lo), hi = K(o.hi), b0 = K(o.belly), b1 = K(o.belly2 || o.belly), tip = K(o.tip);
  return (x, y, z, c, n) => {
    let g = 0, belly;
    if (fast) { c.copy(lo).lerp(hi, ease(-.4, .7, y + (z - .6) * .1)); belly = ease(-.3, -.62, n[1]) * ease(1.25, .9, z); c.lerp(b0, belly); const t = ease(-1.1, -2.6, z); c.lerp(tip, t); g = t * .4; }
    else {
      c.copy(lo).lerp(hi, ease(.1, 1.5, y + z * .5)); belly = ease(0, .06, z - .2 - abs(x) * .7 - ease(.85, 1.2, y) * .8);
      const rib = o.plain ? 0 : ease(.1, .03, abs((y * 4 + abs(x) * .5 + 9) % 1 - .5)) * ease(1.05, .95, y);
      c.lerp(b1, belly).lerp(b0, belly * ease(.9, .3, y)).lerp(hi, belly * rib * .45); const t = ease(-1.02, -1.36, z); c.lerp(tip, t); g = t * .25;
    }
    return max(g, o.mark ? o.mark(x, y, z, c, n, belly, fast) || 0 : 0);
  };
}
export function calmSlug(o) {
  const mat = skinMat(o.rim, .42), root = new Group(), hide = hideOf(o), w = o.w || 1, [hx, hy, hz] = o.head || [.64, .53, .54], head = egg(0, 1.56, .08, hx, hy, hz);
  const parts = [
    { d: egg(0, .2, -.06, .6 * w, .2, .62), c: hide }, { d: limb([[0, .34, -.12, .46 * w], [0, .88, 0, .45 * w], [0, 1.34, .05, .49 * w]], .2), c: hide, k: .26 },
    { d: head, c: hide, k: .24 }, { d: egg(0, 1.36, .37, .43 * hx / .64, .22, .27), c: hide, k: .2 },
    { d: limb(o.tail || [[0, .26, -.42, .36], [0, .2, -.92, .22], [0, .34, -1.24, .12], [0, .6, -1.42, .012]], .12), c: hide, k: .2 },
    { d: both(limb([[.37 * w, .14, .28, .18], [.58 * w, .07, .54, .05]], .1)), c: hide, k: .16 },
    { d: both(limb([[.35 * w, .95, .08, .17], [.6 * w, .86, .24, .13], [.78 * w, .96, .36, .02]], .1)), c: (x, y, z, c, n) => { hide(x, y, z, c, n); const t = ease(.58, .73, abs(x) / w); c.lerp(K(o.tip), t); return t * .25; }, k: .15 },
    ...o.calm(hide, head)];
  const m = new Melt(parts), h = o.tall || 2.9;
  root.add(inked(m.mesh([-1.3, -.03, -1.8], [1.3, h, 1.1], .021, o.shade), mat));
  return { root, mat, tick: o.calmExtra?.(root, mat), ...face(root, m, { x: .28, y: 1.61, w: .21, h: .2, tilt: .16, art: GLOSSY, iris: o.ring, ...o.eye }, { y: 1.29, w: .29, h: .13, art: SMILE, ...o.mouth }) };
}
export function fastSlug(o) {
  const mat = skinMat(o.rim, .5), root = new Group(), hide = hideOf(o, true), w = o.w || 1, head = egg(0, .5, 1.12, .65, .52, .55), A = o.arm || {}, q = A.size || 1;
  const m = new Melt([
    { d: limb([[0, .3, .7, .5 * w], [0, .18, .05, .7 * w], [0, .02, -.85, .53 * w], ...(o.fastTail || [[0, .1, -1.7, .3], [0, .4, -2.4, .12], [0, .7, -2.85, .01]])], .24), c: hide },
    { d: both(egg(.68, .32, .14, .46, .43, .46)), c: hide, k: .3 }, { d: head, c: hide, k: .22 }, { d: egg(0, .13, 1.27, .55, .34, .47), c: hide, k: .18 },
    { d: limb([[-.4, .33, 1.5, .06], [-.24, .16, 1.62, .16], [0, .08, 1.7, .22], [.24, .16, 1.62, .16], [.4, .33, 1.5, .06]], .06), c: o.maw || "#4a1030", k: .04, cut: true },
    { d: egg(0, -.08, 1.5, .22, .08, .2), c: o.tongue || "#ff7f9d", k: .02 }, ...o.fast(hide, head)]);
  root.add(inked(m.mesh([-(o.fastWide || 1.6), -.75, -2.95], [o.fastWide || 1.6, o.fastTall || 2, 1.9], .03, o.shade), mat));
  const f = face(root, m, { x: .29, y: .6, w: .23, h: .195, tilt: .3, art: GLOSSY, iris: o.ring, ...o.eye, ...o.fastEye }, null);
  const tooth = (x, y, z, r, l) => limb([[x, y, z, r], [x, y - l, z + .015, r * .3]], 0);
  root.add(inked(new Melt((o.teeth || [[.055, .26, 1.56, .056, .04], [.165, .28, 1.54, .053, .04], [.27, .32, 1.48, .056, .15]]).map(a => ({ d: both(tooth(...a)), c: "#fffbe8", glow: .25, k: 0 }))).mesh([-.45, -.2, 1.25], [.45, .45, 1.8], .015), mat));
  const F = [[.6, -.3, -.14], [.86, -.23, .04], [1.1, -.34, .2]], paint = (x, y, z, c, n) => { c.copy(K(o.lo)).lerp(K(o.hi), ease(-.5, .4, n[1])); if (A.fade) { const t = ease(.5, 1.25, z); c.lerp(K(A.fade), t); } return 0; }, claw = A.claw || "#fffbe8";
  const arm = new Melt([
    { d: limb([[0, 0, 0, .36], [.5, -.02, .18, .28], [.84, -.24, .62, .33 * q], [.85, -.34, 1.02, .26 * q]], .16), c: paint }, { d: egg(.85, -.33, 1.18, .35, .22, .27), c: paint, k: .12 },
    ...F.map(([x, y, b]) => ({ d: limb([[x, y, 1.28, .145], [x + b * .5, y + .03, 1.54, .125], [x + b, y - .1, 1.74, .095]], .05), c: paint, k: .07 })), { d: limb([[.6, -.44, 1.1, .13], [.42, -.52, 1.3, .11], [.4, -.6, 1.46, .08]], .05), c: paint, k: .07 },
    ...F.map(([x, y, b]) => ({ d: limb([[x + b, y - .08, 1.72, .095], [x + b * 1.15, y - .2, 1.88, .055], [x + b * 1.1, y - .36, 1.95, .005]], .03), c: claw, glow: .15, k: .01 })), { d: limb([[.4, -.59, 1.45, .08], [.42, -.7, 1.56, .045], [.45, -.82, 1.6, .005]], .03), c: claw, glow: .15, k: .01 },
    ...(A.parts || [])]);
  const geo = arm.mesh([-.45, -1.05, -.85], [1.9, 1.1, 2.05], .027, o.shade), arms = [-1, 1].map(s => { const g = new Group(), h = inked(geo, mat); h.scale.x = s; g.add(h); g.position.set(s * .74, .3, .2); root.add(g); return g; });
  const trail = flame(o.trail[0], o.trail[1]); trail.position.set(0, .2, -.7); trail.scale.set(1.05, 1.05, 1); root.add(trail);
  return { root, mat, arms, wings: [], trail, tick: o.fastExtra?.(root, mat), ...f };
}

/* ---- Ferrok: stocky, copper helmet, crystal horn ---- */
const COP = ["#a8562a", "#f0a25c"], copper = fade(COP[0], COP[1], (x, y, z) => ease(-.3, .9, sin(x * 3 + 1) * .15 + (y % 1.2)));
const metal = (y0, y1) => (x, y, z, c, n) => { c.set(COP[0]).lerp(K(COP[1]), ease(-.5, .9, n[1]) * .8 + ease(y0, y1, y) * .2); return 0; };
const CRY = (y0, y1) => fade("#1fc3d6", "#c9fffb", (x, y, z) => ease(y0, y1, y), .2, .55);
export const ferrok = {
  lo: "#128f8c", hi: "#2ccdb8", belly: "#e8ffe6", belly2: "#b9f3d6", tip: "#f0a25c", shade: "#07414f", rim: "#a5fff0", ring: "#ffab1f", w: 1.12, head: [.68, .52, .55], maw: "#4a1a20", trail: ["#0fa79b", "#8dffe8"],
  mouth: { art: GRIN, y: 1.3, w: .28, h: .15 },
  calm(hide, head) {
    const rim = tidy((x, y, z) => { const a = abs(x), k = ease(.25, -.2, z); return (1.84 + a * a * .1) * (1 - k) + 1.42 * k - y; });
    return [
      { d: shell(head, .07, rim), c: metal(1.4, 2.2), k: .015 }, { d: (x, y, z) => hypot(max(abs(head(x, y, z) - .06) - .012, 0), rim(x, y, z) + .035) - .05, c: "#ffc98a", k: .02 },
      { d: gem([0, 1.95, .42], [0, 2.62, .78], .15), c: CRY(2, 2.55), k: .02 }, { d: both(gem([.46, 1.95, .02], [.78, 2.36, -.08], .13)), c: CRY(1.95, 2.3), k: .02 },
      ...[[1.22, -.4, .3, .2], [.86, -.5, .32, .22], [.5, -.62, .32, .22]].map(([y, z, a, b]) => ({ d: egg(0, y, z, a, .2, b), c: metal(y - .2, y + .2), k: .02 })),
      { d: gem([0, 1.2, -.52], [0, 1.52, -.86], .1), c: CRY(1.2, 1.5), k: .01 }, { d: gem([0, .82, -.64], [0, 1.12, -1.02], .1), c: CRY(.85, 1.1), k: .01 },
    ];
  },
  fast(hide, head) {
    const rim = tidy((x, y, z) => { const a = abs(x), k = ease(1.2, .75, z); return (.8 + a * a * .12) * (1 - k) + .36 * k - y; });
    return [
      { d: shell(head, .07, rim), c: metal(.4, 1.1), k: .015 }, { d: (x, y, z) => hypot(max(abs(head(x, y, z) - .06) - .012, 0), rim(x, y, z) + .035) - .05, c: "#ffc98a", k: .02 },
      { d: gem([0, .92, 1.4], [0, 1.5, 1.86], .16), c: CRY(.95, 1.45), k: .02 }, { d: both(gem([.48, .9, .95], [.92, 1.4, .5], .15)), c: CRY(.9, 1.35), k: .02 },
      { d: both(egg(.76, .5, .1, .44, .34, .44)), c: metal(.2, .9), k: .02 }, { d: both(gem([.86, .72, .02], [1.18, 1.2, -.42], .14)), c: CRY(.75, 1.15), k: .01 },
      ...[[.72, -.2, .42], [.52, -.75, .36], [.36, -1.25, .28]].map(([y, z, a]) => ({ d: egg(0, y, z, a, .2, .32), c: metal(y - .2, y + .2), k: .02 })),
      { d: gem([0, .82, -.2], [0, 1.4, -.72], .16), c: CRY(.85, 1.35), k: .01 }, { d: gem([0, .62, -.78], [0, 1.1, -1.28], .13), c: CRY(.65, 1.05), k: .01 },
    ];
  },
  arm: { size: 1.12, claw: "#bffaf6", parts: [{ d: (x, y, z) => max(limb([[.6, -.1, .3, .38], [.84, -.24, .62, .45], [.85, -.34, 1.02, .37]], .16)(x, y, z), abs(z - .68) - .33), c: metal(-.6, .1), k: .02 }, { d: limb([[.6, -.12, .92, .07], [.85, .05, 1.0, .07], [1.12, -.14, .96, .07]], .1), c: "#ffc98a", k: .03 }, { d: gem([.9, .1, .62], [1.12, .62, .32], .13), c: CRY(.1, .55), k: .01 }] },
};

/* ---- Chronix: sleek, ice crest, snowy collar ---- */
const ruff = (y, z0, rx, rz, r, n) => { const B = Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * PI - PI / 2; return egg(cos(a) * rx, y + (i % 2) * .05, z0 - sin(a) * rz, r, r * 1.1, r); }); return both((x, y, z) => { let d = 9; for (const b of B) d = Math.min(d, b(x, y, z)); return d; }); };
const FROST = (y0, y1) => ice("#58c4ff", "#f4feff", y0, y1, .3);
export const chronix = {
  lo: "#1668d8", hi: "#38a8ff", belly: "#f2fcff", belly2: "#bfe9ff", tip: "#e2faff", shade: "#0c2a78", rim: "#c4f2ff", ring: "#2f9dff", w: .95, head: [.61, .53, .53], maw: "#141a52", trail: ["#2f8dff", "#dffaff"],
  eye: { art: EYE, iris: "#35c9ff", tilt: .32, y: 1.6, h: .175 }, fastEye: { y: .58, tilt: .42 }, tall: 2.95,
  mark(x, y, z, c, n, belly, fast) { if (fast) return 0; let m = 0; for (const [px, py, k] of [[.47, 1.4, .042], [.54, 1.47, .03], [.52, 1.34, .026]]) m = max(m, ease(.016, -.012, hypot(abs(x) - px, y - py) - k) * ease(0, .1, z)); c.lerp(K("#dff7ff"), m); return 0; },
  calm: () => [
    { d: ruff(1.1, .03, .5, .47, .15, 9), c: ice("#cfeeff", "#ffffff", 1, 1.2, .12), k: .05 },
    { d: gem([0, 1.98, .2], [.02, 2.86, -.02], .17, { peak: .35 }), c: FROST(2, 2.75), k: .01 }, { d: both(gem([.2, 1.95, .14], [.46, 2.62, -.08], .14, { peak: .35 })), c: FROST(1.95, 2.55), k: .01 }, { d: both(gem([.42, 1.82, .02], [.9, 2.24, -.2], .13, { peak: .35 })), c: FROST(1.85, 2.2), k: .01 },
    ...[[1.5, -.42, .11], [.78, -.44, .1], [.5, -.62, .09]].map(([y, z, r]) => ({ d: gem([0, y, z], [0, y + .26, z - .34], r), c: FROST(y, y + .25), k: .01 })),
  ],
  fast: () => [
    { d: ruff(.3, .58, .62, .32, .2, 7), c: ice("#cfeeff", "#ffffff", .1, .5, .12), k: .05 },
    { d: gem([0, .92, 1.05], [0, 1.62, .2], .18, { peak: .35 }), c: FROST(.9, 1.5), k: .01 }, { d: both(gem([.24, .92, 1.05], [.52, 1.46, .22], .16, { peak: .35 })), c: FROST(.9, 1.4), k: .01 }, { d: both(gem([.48, .78, .98], [1.02, 1.14, .24], .14, { peak: .35 })), c: FROST(.75, 1.1), k: .01 },
    { d: both(gem([.8, .6, .05], [1.42, 1.32, -.85], .17)), c: FROST(.6, 1.25), k: .01 }, { d: both(gem([.62, .62, -.15], [.98, 1.42, -1.1], .15)), c: FROST(.6, 1.35), k: .01 },
    ...[[.78, -.3, .15], [.52, -1, .12], [.34, -1.6, .09]].map(([y, z, r]) => ({ d: gem([0, y, z], [0, y + .5, z - .5], r), c: FROST(y, y + .45), k: .01 })),
  ],
  arm: { claw: "#e6fbff", fade: "#9be0ff", parts: [{ d: gem([.95, .02, .7], [1.32, .5, .1], .14), c: FROST(0, .5), k: .01 }, { d: gem([.72, .06, .6], [.86, .62, .02], .13), c: FROST(0, .6), k: .01 }, { d: gem([1.1, -.2, .78], [1.6, .06, .32], .11), c: FROST(-.2, .05), k: .01 }] },
};

/* ---- Sonara: enormous ears and sound rings ---- */
const inner = (f, out, inn, sx) => { const a = K(out), b = K(inn); return (x, y, z, c) => { const [u, v, w] = f.local(x, y, z), k = ease(.1, -.02, hypot(u / sx[0], (v - sx[1] * .92) / sx[1]) - .72) * ease(0, .02, w); c.copy(a).lerp(b, k); return k * .12; }; };
const hoop = (y, z0, rx, rz, r, tilt = 0) => (x, Y, z) => { const q = hypot(x / rx, (z - z0) / rz) || 1e-6, s = (q - 1) * Math.min(rx, rz); return hypot(s, Y - y - (z - z0) * tilt) - r; };
const waves = (colors, make) => root => { const R = colors.map((h, i) => { const m = new Mesh(new TorusGeometry(1, .045, 8, 48), new MeshBasicMaterial({ color: h, transparent: true, blending: AdditiveBlending, depthWrite: false })); root.add(m); return m; }); const f = t => R.forEach((m, i) => make(m, (t * .55 + i / R.length) % 1)); f(.2); return f; };
export const sonara = {
  lo: "#6a35d9", hi: "#a06bff", belly: "#fff0ff", belly2: "#f3cfff", tip: "#ffd84a", shade: "#2a1070", rim: "#efd0ff", ring: "#ffb31a", w: .96, head: [.62, .53, .53], plain: true, tall: 3.25, maw: "#3a0d4a", trail: ["#8a45ff", "#ffc0ff"],
  mark(x, y, z, c, n, belly, fast) { if (fast) return 0; const r = hypot(x, (y - .52) * .8); let k = 0; for (const R of [.06, .15, .24, .33]) k = max(k, ease(.034, .012, abs(r - R))); c.lerp(K("#b77bff"), belly * k * .85); return 0; },
  calm(hide) {
    const L = leaf([.3, 1.86, .02], [.235, .66, .1], [-.16, .2, -.34]);
    return [{ d: both(L), c: inner(L, "#9a62ff", "#ff9ddb", [.235, .66]), k: .06 }, { d: hoop(1.13, .04, .52, .5, .055, -.12), c: "#ffd84a", glow: .15, k: .012 }, { d: hoop(.98, .02, .505, .49, .045, -.12), c: "#ffd84a", glow: .15, k: .012 },
      { d: limb([[0, 2.02, .22, .1], [.02, 2.2, .24, .07], [.08, 2.32, .32, .01]], .05), c: hide, k: .1 }];
  },
  fast(hide) {
    const L = leaf([.36, .84, .98], [.36, 1.06, .1], [-.5, .1, -1.0]);
    return [{ d: both(L), c: inner(L, "#9a62ff", "#ff9ddb", [.34, 1]), k: .08 }, { d: (x, y, z) => hypot(hypot(x / 1.1, y - .3) - .62, z - .58) - .06, c: "#ffd84a", glow: .2, k: .012 }, { d: (x, y, z) => hypot(hypot(x / 1.12, y - .24) - .7, z - .36) - .05, c: "#ffd84a", glow: .2, k: .012 },
      { d: limb([[0, 1, 1.3, .1], [0, 1.18, 1.22, .07], [.03, 1.3, 1.06, .01]], .05), c: hide, k: .1 }];
  },
  fastExtra: waves(["#ffd84a", "#ff9ddb", "#b07bff", "#ffd84a"], (m, k) => { m.position.set(0, .2 + k * .3, -.9 - k * 3.2); m.scale.setScalar(.75 + k * .75); m.material.opacity = (1 - k) * ease(0, .15, k) * .9; }), fastTall: 2.3, fastWide: 2.4,
  arm: { claw: "#fff1b8", fade: "#c79bff", parts: [.42, .62, .82].map((z, i) => ({ d: (x, y, Z) => hypot(hypot(x - [.72, .83, .85][i], y + [.14, .24, .3][i]) - [.33, .35, .33][i], Z - z) - .045, c: "#ffd84a", glow: .15, k: .012 })) },
};

/* ---- Mirajinx: curled tail, floating mirror shards ---- */
const MIR = (y0, y1) => fade("#3fe0b0", "#e9fff6", (x, y, z) => ease(y0, y1, y + sin(x * 9 + z * 7) * .05), .2, .45);
const curl = (cy, cz, r0, r1, turns, w0, w1, start = PI / 2, n = 14) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = start + t * turns * PI * 2, r = r0 + (r1 - r0) * t; return [0, cy + sin(a) * r, cz + cos(a) * r, w0 + (w1 - w0) * t]; });
const shards = (list, cell) => new Melt(list.map(([a, b, r, p]) => ({ d: gem(a, b, r, { n: 4, peak: .42 }), c: p ? fade("#ff8fc8", "#fff0f8", (x, y) => ease(a[1], b[1], y), .2, .4) : MIR(a[1], b[1] + .01), k: 0 })));
export const mirajinx = {
  lo: "#e8307f", hi: "#ff6fae", belly: "#f3fff8", belly2: "#c9ffe6", tip: "#5cf0c0", shade: "#7a0f55", rim: "#ffd0e6", ring: "#19c994", w: 1, plain: false, maw: "#4d0b38", trail: ["#ff3f97", "#7dffd0"], tall: 2.7,
  tail: [[0, .26, -.42, .34], [0, .2, -.78, .24], ...curl(.62, -1.08, .43, .1, 1.15, .19, .06, -PI / 2 - .1).map(([x, y, z, r]) => [x, y, 2 * -1.08 - z, r])],
  mark(x, y, z, c, n, belly, fast) {
    const s = (a, b, k) => ease(.022, -.012, abs(a) + abs(b) * .8 - k), v = abs(x); let m = 0;
    if (!fast) { for (const [px, py, k] of [[.5, 1.36, .055], [.57, 1.52, .035]]) m = max(m, s(v - px, y - py, k) * ease(0, .1, z)); for (const [px, py, k] of [[.2, 1.5, .1], [.22, 1.05, .11], [.26, .62, .11], [0, 1.27, .09], [0, .84, .1]]) m = max(m, s(v - px, y - py, k) * ease(-.1, -.2, z)); }
    else for (const [px, pz, k] of [[.3, .2, .12], [.28, -.35, .12], [.2, -.9, .1], [0, -.08, .12], [0, -.62, .11]]) m = max(m, s(v - px, z - pz, k) * ease(.2, .4, n[1]));
    c.lerp(K("#5cf0c0"), m); return m * .25;
  },
  calm: hide => [
    { d: both(limb([[.38, 1.88, .04, .15], [.5, 2.06, .02, .11], [.56, 2.22, .06, .07], [.55, 2.33, .14, .012]], .07)), c: (x, y, z, c, n) => { hide(x, y, z, c, n); const t = ease(2.12, 2.3, y); c.lerp(K("#5cf0c0"), t); return t * .25; }, k: .1 },
    { d: limb([[0, 1.98, .1, .17], [0, 2.2, .0, .15], [0, 2.36, .06, .115], [0, 2.4, .22, .085], [0, 2.3, .3, .06], [0, 2.22, .24, .04]], .05), c: (x, y, z, c, n) => { hide(x, y, z, c, n); const t = ease(2.1, 2.36, y + z * .2); c.lerp(K("#5cf0c0"), t); return t * .25; }, k: .1 },
  ],
  fast: hide => [
    { d: both(limb([[.38, .86, 1.02, .17], [.56, 1.08, .74, .135], [.72, 1.28, .5, .09], [.8, 1.42, .36, .05], [.8, 1.5, .4, .008]], .07)), c: (x, y, z, c, n) => { hide(x, y, .9, c, n); const t = ease(1.15, 1.42, y); c.lerp(K("#5cf0c0"), t); return t * .25; }, k: .1 },
    { d: limb([[0, .96, 1.12, .18], [0, 1.18, .92, .16], [0, 1.36, .84, .12], [0, 1.46, .96, .085], [0, 1.38, 1.08, .06], [0, 1.3, 1.02, .04]], .05), c: (x, y, z, c, n) => { hide(x, y, .9, c, n); const t = ease(1.08, 1.36, y); c.lerp(K("#5cf0c0"), t); return t * .25; }, k: .1 },
  ],
  fastTail: [[0, .05, -1.5, .3], [0, .1, -2, .19], ...curl(.52, -2.2, .4, .1, 1.05, .16, .05, -PI / 2, 12).map(([x, y, z, r]) => [x, y, -4.4 - z, r])],
  calmExtra(root, mat) {
    const geo = shards([[[0, -.16, 0], [0, .2, 0], .085]]).mesh([-.15, -.22, -.15], [.15, .26, .15], .02), S = [0, 1, 2].map(() => { const g = inked(geo, mat); root.add(g); return g; });
    const f = t => S.forEach((g, i) => { const a = t * .7 + i * 2.1; g.position.set(cos(a) * 1.12, 1.25 + sin(t * 1.3 + i * 2) * .18, sin(a) * 1.0 - .1); g.rotation.set(.2, a * 2, .3); }); f(.6); return f;
  },
  fastExtra(root, mat) {
    const geo = shards([[[.1, .1, 0], [1.5, 1.35, -.75], .2], [[.25, -.05, -.1], [1.85, .72, -.95], .19, 1], [[.2, -.2, -.25], [1.65, .1, -1.2], .16], [[.1, -.3, -.45], [1.15, -.35, -1.35], .13, 1]]).mesh([0, -.6, -1.5], [2, 1.5, .25], .028), W = [-1, 1].map(s => { const g = new Group(), h = inked(geo, mat); h.scale.x = s; g.add(h); g.position.set(s * .72, .78, -.25); root.add(g); return g; });
    const f = t => W.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.z = s * (sin(t * 4.2) * .22 + .05); g.position.y = .78 + sin(t * 2 + 1) * .05; }); f(.4); return f;
  }, fastTall: 1.8,
  arm: { claw: "#c9ffe9", fade: "#ff9cc8", parts: [{ d: gem([.92, .02, .66], [1.2, .46, .16], .13, { n: 4 }), c: MIR(0, .45), k: .01 }, { d: gem([1.1, -.22, .74], [1.5, .02, .3], .1, { n: 4 }), c: MIR(-.2, .05), k: .01 }] },
};
