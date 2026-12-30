/* Voltip, redesigned: a lightning slug with a storm-dark mask. */
import { Color, Group } from "three";
import { flame, Melt, blade, both, ease, egg, face, inked, limb, skinMat, tidy } from "./melt.js";

const { abs, sin, max } = Math, NAVY = new Color("#28266b"), DEEP = new Color("#17163f"), GOLD = new Color("#ffc21f"), AMBER = new Color("#f08a12"), CREAM = new Color("#fff0b8"), CYAN = new Color("#55e6ff");
/* a jagged stripe across the back */
const zig = (v, u) => abs(((v * 2.1 + (abs(((u * 2.4) % 1 + 1) % 1 - .5) * .62)) % 1 + 1) % 1 - .5);
const bolt = s => [[-.13, 0], [.15, -.02], [.3, .42], [.18, .43], [.46, 1.06], [.0, .5], [.12, .46]].map(([x, y]) => [x * s, y * s]);
const boltPaint = f => (x, y, z, c) => { const e = -f.edge(x, y, z), k = ease(.03, .075, e); c.copy(NAVY).lerp(CYAN, k); return k * .75; };

export function voltipCalm() {
  const mat = skinMat("#ffe27a", .42), root = new Group();
  const hide = (x, y, z, c) => {
    c.copy(AMBER).lerp(GOLD, ease(.05, 1.2, y + z * .35));
    const belly = ease(.0, .055, z - .1 - abs(x) * .75 - ease(1.05, 1.5, y) * .7 + ease(.5, 0, y) * .06); c.lerp(CREAM, belly); c.lerp(AMBER, belly * .5 * ease(.1, .03, abs((y * 4.2 + abs(x) * .8) % 1 - .5)) * ease(1.15, 1, y));
    const back = ease(-.02, -.1, z + abs(x) * .25) * (1 - belly), s = ease(.2, .13, zig(y - z * .55, x)); c.lerp(NAVY, back * s * .95);
    c.lerp(NAVY, ease(-1.22, -1.32, z)); return 0;
  };
  const head = egg(0, 1.68, .14, .56, .5, .5), ear = both(blade(bolt(1.5), .085, { at: [.3, 1.9, .02], rz: -.3, ry: .35, rx: -.42 })), crest = blade([[-.2, 0], [.16, 0], [.02, .2], [-.12, .4], [-.42, .62], [-.3, .3]], .05, { at: [0, 2.08, .02], ry: -Math.PI / 2 });
  const brow = tidy((x, y, z) => { const a = abs(x), front = 1.57 + a * .66 - ease(.4, .5, a) * .78, k = ease(.2, -.2, z); return front * (1 - k) + (1.3 + a * .35) * k - y; });
  const m = new Melt([
    { d: egg(0, .2, -.06, .56, .2, .6), c: hide },
    { d: limb([[0, .3, -.16, .42], [0, .8, -.04, .39], [0, 1.3, .08, .43]], .2), c: hide, k: .28 },
    { d: head, c: hide, k: .22 },
    { d: egg(0, 1.45, .4, .36, .2, .24), c: hide, k: .18 },
    { d: limb([[0, .24, -.4, .33], [0, .17, -.95, .2], [0, .3, -1.36, .11], [0, .66, -1.6, .015]], .15), c: hide, k: .22 },
    { d: both(limb([[.34, .14, .28, .17], [.58, .06, .62, .02]], .1)), c: hide, k: .16 },
    { d: both(limb([[.28, .98, .08, .17], [.52, .86, .26, .13], [.68, .7, .46, .015]], .1)), c: hide, k: .14 },
    { d: (x, y, z) => { const a = head(x, y, z) - .05, b = brow(x, y, z), h = max(.05 - abs(a - b), 0) / .05; return max(a, b) + h * h * h * .05 / 6; }, c: (x, y, z, c) => { c.copy(DEEP).lerp(NAVY, ease(1.5, 2.1, y)); }, k: .012, line: true },
    { d: both(limb([[.07, 1.7, .63, .045], [.32, 1.9, .54, .075], [.56, 2.02, .26, .075], [.78, 2.1, -.06, .008]], .06)), c: "#322f88", k: .05 },
    { d: ear, c: boltPaint(ear), k: .05, line: true },
    { d: crest, c: boltPaint(crest), k: .05, line: true },
    { d: (x, y, z) => (abs(x) * 1.5 + abs(y - 1.93) * .95 + abs(z - .66) * 1.1 - .125) * .6, c: "#9ff4ff", glow: .8, k: 0, line: true },
  ]);
  root.add(inked(m.mesh([-1.15, -.03, -1.75], [1.15, 3.1, 1], .021), mat));
  return { root, mat, ...face(root, m, { x: .225, y: 1.625, w: .2, h: .165, tilt: .42 }, { y: 1.36, w: .25, h: .15 }) };
}

/* transformed: a storm on two fists */
export function voltipFast() {
  const mat = skinMat("#ffe27a", .5), root = new Group();
  const hide = (x, y, z, c, n) => {
    c.copy(AMBER).lerp(GOLD, ease(-.5, .5, y)); const under = ease(-.25, -.6, n[1] + ease(.6, 1, z) * .12) * ease(-2.2, -1, z); c.lerp(CREAM, under);
    const s = ease(.2, .13, zig(z * .62, x * .8)); c.lerp(NAVY, ease(.1, .45, n[1]) * ease(.75, .5, z) * s); c.lerp(NAVY, ease(-1.9, -2.3, z)); return 0;
  };
  const head = egg(0, .46, 1.12, .52, .43, .5), ear = both(blade(bolt(1.9), .1, { at: [.3, .66, 1], rz: -.5, ry: .5, rx: -.95 }));
  const brow = tidy((x, y, z) => { const a = abs(x), front = .47 + a * .6 - ease(.38, .5, a) * .6, k = ease(1.2, .8, z); return front * (1 - k) + (.2 + a * .3) * k - y; });
  const fin = (z, y, s) => blade([[-.2 * s, -.15], [.2 * s, -.15], [.02 * s, .3 * s], [-.55 * s, .72 * s], [-.3 * s, .25 * s]], .06, { at: [0, y, z], ry: -Math.PI / 2 });
  const fins = [fin(.35, .78, 1), fin(-.35, .72, 1.05), fin(-1.05, .5, .8)];
  const maw = "#4a0a22", tooth = (x, y, z, r, dy) => ({ d: both(limb([[x, y, z, r], [x * .98, y + dy * .6, z + .05, r * .6], [x * .95, y + dy, z + .03, .006]], .02)), c: "#fffbe8", glow: .25, k: 0 });
  const m = new Melt([
    { d: limb([[0, .3, .75, .46], [0, .16, .1, .66], [0, 0, -.8, .52], [0, .12, -1.7, .28], [0, .45, -2.4, .1], [0, .75, -2.8, .01]], .3), c: hide },
    { d: both(egg(.66, .32, .16, .46, .42, .46)), c: hide, k: .3 },
    { d: head, c: hide, k: .2 },
    { d: egg(0, .08, 1.24, .47, .29, .45), c: hide, k: .16 },
    { d: egg(0, .15, 1.7, .37, .2, .42), c: maw, k: .05, cut: true, soft: .004 },
    { d: egg(0, .03, 1.38, .2, .07, .22), c: "#ff6d8a", k: .02 },
    { d: (x, y, z) => { const a = head(x, y, z) - .055, b = brow(x, y, z), h = max(.05 - abs(a - b), 0) / .05; return max(a, b) + h * h * h * .05 / 6; }, c: (x, y, z, c) => { c.copy(DEEP).lerp(NAVY, ease(.4, .9, y)); }, k: .012, line: true },
    { d: ear, c: boltPaint(ear), k: .06, line: true },
    { d: both(limb([[.06, .56, 1.6, .045], [.3, .74, 1.5, .08], [.55, .88, 1.2, .08], [.86, 1.02, .72, .008]], .06)), c: "#322f88", k: .05 },
    ...fins.map(f => ({ d: f, c: boltPaint(f), k: .05, line: true })),
    { d: (x, y, z) => (abs(x) * 1.5 + abs(y - .76) * 1.05 + abs(z - 1.53) * 1.1 - .14) * .6, c: "#9ff4ff", glow: .8, k: 0, line: true },
  ]);
  root.add(inked(m.mesh([-1.75, -.75, -2.9], [1.75, 2.1, 1.8], .029), mat));
  const f = face(root, m, { x: .225, y: .53, w: .215, h: .15, tilt: .46 }, null);

  root.add(inked(new Melt([tooth(.24, .32, 1.42, .058, -.2), tooth(.1, .35, 1.51, .042, -.11), tooth(.25, -.0, 1.41, .05, .18), tooth(.11, -.05, 1.5, .036, .1)]).mesh([-.45, -.2, 1.2], [.45, .5, 1.8], .015), mat));

  // one great arm, mirrored for the other side
  const spur = blade([[-.22, 0], [.22, 0], [.1, .32], [.24, .3], [-.12, .95], [-.05, .46], [-.2, .48]], .07, { at: [.86, -.12, .5], rz: -.55, rx: -.75 });
  const finger = (x, y, bx) => [[x, y, 1.28, .135], [x + bx * .5, y + .03, 1.52, .115], [x + bx, y - .12, 1.72, .09]], claw = (x, y, bx) => limb([[x + bx, y - .1, 1.7, .085], [x + bx * 1.15, y - .24, 1.86, .05], [x + bx * 1.1, y - .4, 1.93, .004]], .03);
  const F = [[.62, -.3, -.12], [.86, -.24, .05], [1.08, -.34, .2]], arm = new Melt([
    { d: limb([[0, 0, 0, .36], [.5, -.02, .18, .28], [.84, -.24, .62, .33], [.85, -.34, 1.02, .25]], .16), c: (x, y, z, c, n) => { c.copy(AMBER).lerp(GOLD, ease(-.5, .4, n[1])); return 0; } },
    { d: egg(.85, -.34, 1.18, .33, .2, .25), c: "#ffc21f", k: .12 },
    ...F.map(a => ({ d: limb(finger(...a), .05), c: "#ffc21f", k: .06 })), { d: limb([[.62, -.44, 1.1, .12], [.44, -.52, 1.3, .1], [.42, -.62, 1.46, .075]], .05), c: "#ffc21f", k: .06 },
    ...F.map(a => ({ d: claw(...a), c: "#b9f6ff", glow: .35, k: .01 })), { d: limb([[.42, -.61, 1.45, .07], [.43, -.72, 1.56, .04], [.46, -.84, 1.6, .004]], .03), c: "#b9f6ff", glow: .35, k: .01 },
    { d: (x, y, z) => max(limb([[.5, -.02, .18, .32], [.84, -.24, .62, .385], [.85, -.34, 1.02, .3]], .16)(x, y, z), abs(z - .66 + abs(x - .85) * .35) - .27) , c: (x, y, z, c) => { const k = ease(.05, .02, abs(abs(z - .66 + abs(x - .85) * .35) - .18)); c.copy(NAVY).lerp(CYAN, k); return k * .6; }, k: .02, line: true },
    { d: spur, c: boltPaint(spur), k: .04, line: true },
  ]);
  const geo = arm.mesh([-.45, -1, -.45], [1.6, 1, 2.05], .025), arms = [-1, 1].map(s => { const g = new Group(), h = inked(geo, mat); h.scale.x = s; g.add(h); g.position.set(s * .72, .3, .2); root.add(g); return g; });
  const trail = flame("#ffb300", "#55e6ff"); trail.position.set(0, .2, -.9); root.add(trail);
  return { root, mat, arms, wings: [], trail, ...f };
}
