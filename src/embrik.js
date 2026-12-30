/* Embrik, redesigned: a chunky little fire slug, all orange and yellow. */
import { Color, Group } from "three";
import { flame, GLOSSY, Melt, SMILE, both, ease, egg, face, inked, limb, skinMat } from "./melt.js";

const { abs, max, sin } = Math;
const EMBER = new Color("#f4590f"), CORAL = new Color("#ff7d1e"), GOLD = new Color("#ffc832"), PALE = new Color("#ffe88f"), WARM = "#a83a06", RED = "#e01f14";
/* glowing veins */
const crack = (x, y, z) => { const a = sin(x * 5.2 + sin(y * 6.1 + z * 2) * 1.4) + sin(y * 5.6 + z * 5 + sin(x * 4.4 - z * 3) * 1.3); return ease(.15, .03, abs(a)); };
const fire = (y0, y1, axis = 1) => (x, y, z, c) => { const t = ease(y0, y1, axis ? y : -z); c.copy(EMBER).lerp(CORAL, ease(0, .3, t)).lerp(GOLD, ease(.25, .7, t)).lerp(PALE, ease(.7, 1, t)); return .35 + t * .45; };

export function embrikCalm() {
  const mat = skinMat("#ffb35c", .42), root = new Group();
  const hide = (x, y, z, c, n) => {
    c.copy(EMBER).lerp(CORAL, ease(.1, 1.5, y + z * .5));
    const belly = ease(0, .06, z - .2 - abs(x) * .7 - ease(.85, 1.2, y) * .8), rib = ease(.1, .03, abs((y * 4 + abs(x) * .5 + 9) % 1 - .5)) * ease(1.05, .95, y);
    c.lerp(GOLD, belly).lerp(PALE, belly * ease(.75, .2, y) * .6).lerp(CORAL, belly * rib * .6);
    const k = crack(x, y, z) * ease(-.1, -.28, z + abs(x) * .2); c.lerp(GOLD, k * .85); const t = ease(-1.05, -1.4, z); c.lerp(GOLD, t); return max(belly * .16, k * .3, t * .3);
  };
  const head = egg(0, 1.56, .08, .64, .53, .54);
  const ear = limb([[.37, 1.86, .02, .17], [.52, 2.03, -.02, .125], [.65, 2.19, -.09, .07], [.72, 2.33, -.18, .004]], .08);
  const tuft = (x, s, lean, z = 0) => limb([[x, 1.95, .1 + z, .16 * s], [x + lean * .2 + .05 * s, 1.95 + .27 * s, .04 + z, .155 * s], [x + lean * .65 - .06 * s, 1.95 + .53 * s, -.05 + z, .1 * s], [x + lean + .02, 1.95 + .76 * s, -.14 + z, .045 * s], [x + lean * 1.25 + .07 * s, 1.95 + .92 * s, -.22 + z, .003]], .1);
  const m = new Melt([
    { d: egg(0, .2, -.06, .62, .2, .62), c: hide },
    { d: limb([[0, .34, -.12, .47], [0, .88, 0, .46], [0, 1.34, .05, .5]], .2), c: hide, k: .26 },
    { d: head, c: hide, k: .24 },
    { d: egg(0, 1.36, .37, .43, .22, .27), c: hide, k: .2 },
    { d: limb([[0, .26, -.42, .36], [0, .2, -.92, .22], [0, .34, -1.24, .12], [0, .6, -1.42, .012]], .15), c: hide, k: .22 },
    { d: both(limb([[.38, .14, .28, .18], [.6, .07, .54, .05]], .1)), c: hide, k: .16 },
    { d: both(limb([[.36, .95, .08, .17], [.62, .86, .24, .13], [.8, .96, .36, .02]], .1)), c: (x, y, z, c, n) => { hide(x, y, z, c, n); const t = ease(.6, .74, abs(x)); c.lerp(GOLD, t); return t * .5; }, k: .15 },
    { d: both(ear), c: (x, y, z, c, n) => { hide(x, y, z, c, n); const t = ease(2.12, 2.3, y); c.lerp(GOLD, t); return t * .3; }, k: .1 },
    { d: tuft(0, .92, .1), c: fire(1.95, 2.72), k: .06 }, { d: both(tuft(.15, .62, .1, -.1)), c: fire(1.92, 2.45), k: .06 }, { d: tuft(0, .66, 0, -.34), c: fire(1.85, 2.45), k: .06 },
    ...[[1.52, -.44, .13], [1.1, -.47, .13], [.68, -.52, .12]].map(([y, z, r]) => ({ d: limb([[0, y, z, r], [0, y + .16, z - .2, .008]], 0), c: fire(y - .1, y + .22), k: .06 })),
  ]);
  root.add(inked(m.mesh([-1.25, -.03, -1.55], [1.25, 3, 1.05], .021, WARM), mat));
  return { root, mat, ...face(root, m, { x: .29, y: 1.62, w: .215, h: .205, tilt: .16, iris: RED, art: GLOSSY }, { y: 1.29, w: .3, h: .13, art: SMILE }) };
}

/* transformed: arms and tail burn away into fire */
export function embrikFast() {
  const mat = skinMat("#ffb35c", .5), root = new Group();
  const hide = (x, y, z, c, n) => {
    c.copy(EMBER).lerp(CORAL, ease(-.4, .7, y + (z - .6) * .3)); const under = ease(-.3, -.62, n[1]) * ease(1.25, .9, z); c.lerp(GOLD, under);
    const k = crack(x, y, z) * ease(.1, .5, n[1]) * ease(.75, .45, z); c.lerp(GOLD, k * .85); const t = ease(-.9, -2.3, z); c.lerp(GOLD, t); return max(k * .3, under * .12, t * .7);
  };
  const head = egg(0, .5, 1.12, .66, .53, .55);
  const ear = limb([[.4, .84, .98, .19], [.64, 1.06, .72, .15], [.86, 1.24, .38, .095], [1.02, 1.36, .02, .045], [1.08, 1.4, -.22, .004]], .08);
  const lick = (x, y, z, s, up = 1) => limb([[x, y, z, .17 * s], [x * 1.08, y + .24 * s * up, z - .26 * s, .15 * s], [x * 1.05, y + .32 * s * up, z - .62 * s, .1 * s], [x * 1.2, y + .52 * s * up, z - .95 * s, .045 * s], [x * 1.2, y + .55 * s * up, z - 1.25 * s, .003]], .1);
  const m = new Melt([
    { d: limb([[0, .3, .7, .5], [0, .18, .05, .72], [0, .02, -.85, .55], [0, .1, -1.7, .32], [0, .4, -2.4, .12], [0, .7, -2.85, .01]], .3), c: hide },
    { d: both(egg(.68, .32, .14, .46, .43, .46)), c: hide, k: .3 },
    { d: head, c: hide, k: .22 },
    { d: egg(0, .13, 1.27, .56, .34, .47), c: hide, k: .18 },
    { d: limb([[-.4, .34, 1.5, .06], [-.24, .16, 1.62, .17], [0, .07, 1.7, .235], [.24, .16, 1.62, .17], [.4, .34, 1.5, .06]], .06), c: "#4f0d1c", k: .04, cut: true, soft: .004 },
    { d: egg(0, -.09, 1.5, .22, .08, .2), c: "#ff7f8d", k: .02 },
    { d: both(limb([[.07, .8, 1.64, .022], [.24, .84, 1.6, .042], [.46, .95, 1.45, .036], [.6, 1, 1.28, .006]], .04)), c: "#ff8412", glow: .1, k: .02 },
    { d: both(ear), c: (x, y, z, c, n) => { hide(x, y, .9, c, n); const t = ease(.25, -.1, z); c.lerp(GOLD, t); return t * .3; }, k: .12 },
    { d: both(limb([[.15, .95, 1.36, .085], [.17, 1.12, 1.35, .06], [.2, 1.3, 1.26, .005]], .04)), c: "#ffd23f", glow: .15, k: .025 },
    { d: lick(0, .84, .72, 1.1), c: fire(-.85, .4, 0), k: .08 }, { d: both(lick(.2, .8, .66, .8, .8)), c: fire(-.8, .3, 0), k: .06 },
    { d: lick(0, .82, .15, 1.05), c: fire(-.1, .95, 0), k: .06 }, { d: lick(0, .62, -.6, .9), c: fire(.6, 1.5, 0), k: .06 },
  ]);
  root.add(inked(m.mesh([-1.5, -.75, -2.95], [1.5, 1.9, 1.85], .028, WARM), mat));
  const f = face(root, m, { x: .29, y: .6, w: .235, h: .205, tilt: .24, iris: RED, art: GLOSSY }, null);
  // a neat upper row of teeth with two fangs
  const tooth = (x, y, z, r, l) => limb([[x, y, z, r], [x, y - l, z + .015, r * .35]], 0);
  root.add(inked(new Melt([[.055, .27, 1.57, .058, .05], [.165, .29, 1.55, .055, .05], [.27, .33, 1.49, .058, .14]].map(a => ({ d: both(tooth(...a)), c: "#fffbe8", glow: .25, k: 0 }))).mesh([-.45, 0, 1.3], [.45, .45, 1.75], .014), mat));

  const molten = (x, y, z, c, n) => { const t = ease(.15, .95, x * .8 + z * .35), s = ease(-.5, .8, sin(z * 5.5 + y * 7 + sin(x * 7 + z * 3) * 1.2)); c.copy(EMBER).lerp(CORAL, ease(0, .5, t)).lerp(GOLD, ease(.3, 1, t) * (.35 + s * .65)).lerp(EMBER, ease(.35, -.6, z) * .75).lerp(PALE, ease(.5, 1, n[1]) * t * s * .5); return .08 + t * .2; };
  const F = [[.6, -.3, -.14], [.86, -.23, .04], [1.1, -.34, .2]], tongue = (x, y, z, s, o) => ({ d: limb([[x, y, z, .17 * s], [x + o * .16, y + .16 * s, z - .32 * s, .15 * s], [x + o * .3, y + .16 * s, z - .68 * s, .09 * s], [x + o * .5, y + .32 * s, z - 1.1 * s, .004]], .1), c: (x, y, z, c, n) => { return molten(x, y, z, c, n) + .12; }, k: .1 });
  const arm = new Melt([
    { d: limb([[0, 0, 0, .37], [.5, -.02, .18, .3], [.84, -.24, .62, .35], [.85, -.34, 1.02, .27]], .16), c: molten }, { d: egg(.85, -.33, 1.18, .36, .22, .27), c: molten, k: .12 },
    ...F.map(([x, y, b]) => ({ d: limb([[x, y, 1.28, .15], [x + b * .5, y + .03, 1.54, .13], [x + b, y - .1, 1.74, .1]], .05), c: molten, k: .07 })), { d: limb([[.6, -.44, 1.1, .13], [.42, -.52, 1.3, .115], [.4, -.6, 1.46, .085]], .05), c: molten, k: .07 },
    ...F.map(([x, y, b]) => ({ d: limb([[x + b, y - .08, 1.72, .1], [x + b * 1.15, y - .2, 1.88, .06], [x + b * 1.1, y - .36, 1.95, .005]], .03), c: "#fff0b0", glow: .12, k: .01 })), { d: limb([[.4, -.59, 1.45, .085], [.42, -.7, 1.56, .05], [.45, -.82, 1.6, .005]], .03), c: "#fff0b0", glow: .12, k: .01 },
    tongue(.95, -.02, .62, 1.15, 1), tongue(.72, .08, .45, 1, .3), tongue(1.08, -.26, .7, .95, 1.1), tongue(.85, -.46, .6, .85, .4),
  ]);
  const geo = arm.mesh([-.45, -1, -.85], [2, .75, 2.05], .025, WARM), arms = [-1, 1].map(s => { const g = new Group(), h = inked(geo, mat); h.scale.x = s; const t = flame("#ff3a08", "#ff9a24"); t.scale.set(.42, .42, .5); t.position.set(.9, -.15, .75); t.rotation.y = -.22; h.add(t); g.add(h); g.position.set(s * .74, .3, .2); root.add(g); return g; });
  const trail = flame("#ff3a08", "#ff9a24"); trail.position.set(0, .2, -.7); trail.scale.set(1.1, 1.1, 1.05); root.add(trail);
  const core = flame("#ff8a1c", "#ffe48a"); core.scale.set(.62, .62, .9); core.material.uniforms.t = trail.material.uniforms.t; trail.add(core);
  return { root, mat, arms, wings: [], trail, ...f };
}
