/* The design of Shifo and his blaster: shapes and paint only. Used when building
   assets/shifo.glb and assets/blaster.glb; the site itself just loads those files.
   He is sculpted standing with his arms out at 45 degrees, facing +z, ready for a skeleton. */
import { Color } from "three";
import { both, ease, egg, gem, limb, tidy } from "./melt.js";

const { abs, hypot, max, min, sin, cos, atan2, PI } = Math, K = h => new Color(h);
export const TILT = .78, HIP = 2.38; // arm angle, hip height
/* joint positions in the sculpting pose; every bone's rest direction is straight down (arms, legs) or up */
export const JOINTS = {
  hips: [0, HIP, 0], spine: [0, HIP + .3, 0], chest: [0, HIP + .72, 0], head: [0, HIP + 1.31, .02],
  shoulder: [.49, HIP + 1.12, 0], elbow: -.72, wrist: -1.36, thigh: [.19, HIP - .04, 0], knee: 1.27, ankle: .2,
};
const SKIN = K("#e8b083"), BLUSH = K("#d98a62"), HAIR = K("#151934"), SHINE = K("#3f4a90"), BLACK = K("#1b1d28"), SOFT = K("#2d3142"), WHITE = K("#eef3f8"), GREY = K("#8d97a8"), STEEL = K("#4b5364"), ORANGE = K("#ff7a1a"), DEEP = K("#d9540b"), JEANS = K("#2b4a86"), WASH = K("#456bb0"), CYAN = K("#4fe0ff"), BLUE = K("#1f8dff");
const flat = (k, g = 0) => (x, y, z, c) => { c.copy(k); return g; };
const ring = (y, z0, rx, rz, r, tilt = 0) => (x, Y, z) => { const q = hypot(x / rx, (z - z0) / rz) || 1e-6, s = (q - 1) * min(rx, rz); return hypot(s, Y - y - (z - z0) * tilt) - r; };
const box = (cx, cy, cz, a, b, d, r) => (x, y, z) => { const X = abs(x - cx) - a, Y = abs(y - cy) - b, Z = abs(z - cz) - d; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r; };
const line = (d, w, soft = .004) => ease(w + soft, w, abs(d)); // a crisp painted line where d is near 0
/* arm space: y runs down the arm from the shoulder, x is outward, z is forward */
export const armLocal = (x, y, z, s) => { x = (x * s) - JOINTS.shoulder[0]; y -= JOINTS.shoulder[1]; const c = cos(TILT), k = sin(TILT); return [x * c + y * k, -x * k + y * c, z]; };
const onArm = (f, s) => (x, y, z) => { const p = armLocal(x, y, z, s); return f(p[0] * s, p[1], p[2]); };
const bothArms = f => (x, y, z) => { const p = armLocal(abs(x), y, z, 1); return f(p[0], p[1], p[2]); };

/* ---------- head, in its own space: the neck joint is the origin ---------- */
const skull = egg(0, .68, 0, .385, .425, .4);
const hairline = tidy((x, y, z) => { const k = ease(.2, -.06, z); return (.93 - abs(x) * .1) * (1 - k) + (.44 + abs(x) * .12) * k - y; });
const hair = (x, y, z, c, n) => { c.copy(HAIR).lerp(SHINE, ease(.35, .95, n[1] * .8 + n[2] * .25 + sin(x * 38 + z * 11 + y * 7) * .1) * .6); return 0; };
const streak = (x, y, z, c, n) => { hair(x, y, z, c, n); const k = ease(.95, .8, y); c.lerp(CYAN, k); return k * .12; };
const lock = (pts, k = .05) => limb(pts, k);
export const FACE = { eye: [.152, .63], mouth: [0, .385] };
export function headParts() {
  const skin = (x, y, z, c) => { c.copy(SKIN).lerp(BLUSH, max(ease(.13, .02, hypot(abs(x) - .235, (y - .5) * 1.3)) * ease(.1, .25, z) * .5, ease(.06, .01, hypot(x, y - .555) - .0) * ease(.38, .44, z) * .35)); c.lerp(BLUSH, ease(.26, .1, y) * .35); const u = (abs(x) - .06) / .205, by = .752 + .05 * sin(min(1, max(0, u)) * 2.05), bw = .019 * (1 - max(0, u) * .75); if (z > .1) c.lerp(HAIR, ease(bw + .003, bw, abs(y - by)) * ease(-.02, 0, u) * ease(1.02, 1, u)); return 0; };
  const cap = (x, y, z) => { const a = skull(x, y, z) - .05, b = hairline(x, y, z), h = max(.05 - abs(a - b), 0) / .05; return max(a, b) + h * h * h * .05 / 6; };
  const P = [
    { d: limb([[0, -.16, -.04, .14], [0, .3, .02, .13]]), c: skin }, { d: skull, c: skin, k: .1 }, { d: egg(0, .48, .07, .275, .26, .29), c: skin, k: .12 }, { d: egg(0, .3, .2, .1, .08, .1), c: skin, k: .1 },
    { d: limb([[0, .68, .375, .026], [0, .565, .435, .036]], .03), c: skin, k: .05 }, { d: both(egg(.385, .6, -.02, .05, .1, .068)), c: skin, k: .03 }, { d: cap, c: hair, k: .012 },
    // the fringe parts on his left and sweeps across to his right
    ...[
      [[.18, 1.06, .2, .12], [-.02, 1.05, .37, .115], [-.22, .93, .4, .085], [-.37, .7, .29, .008]],
      [[.12, 1.1, .16, .12], [-.14, 1.08, .3, .11], [-.35, .92, .24, .08], [-.45, .64, .1, .008]],
      [[.2, 1.05, .22, .1], [.33, .94, .22, .08], [.42, .74, .12, .008]],
    ].map(p => ({ d: lock(p), c: hair, k: .045 })),
    { d: lock([[.1, 1.04, .3, .085], [-.03, .97, .41, .07], [-.15, .82, .425, .008]]), c: streak, k: .03, crisp: true },
    // spikes up and back
    ...[
      [[.0, 1.08, .12, .15], [.08, 1.28, .06, .11], [.22, 1.46, -.02, .008]], [[-.18, 1.06, .1, .14], [-.2, 1.24, .02, .1], [-.16, 1.42, -.1, .008]], [[.2, 1.04, .06, .14], [.33, 1.18, -.02, .1], [.52, 1.27, -.12, .008]],
      [[-.05, 1.06, -.1, .16], [-.02, 1.24, -.24, .12], [.08, 1.38, -.42, .008]], [[.2, 1, -.12, .15], [.34, 1.08, -.28, .11], [.5, 1.1, -.46, .008]], [[-.24, .98, -.1, .15], [-.37, 1.08, -.22, .1], [-.5, 1.14, -.38, .008]],
      [[-.12, .88, -.26, .17], [-.18, .94, -.44, .11], [-.24, .92, -.63, .008]], [[.14, .86, -.26, .17], [.22, .88, -.44, .11], [.32, .84, -.62, .008]],
      [[-.22, .62, -.26, .13], [-.27, .48, -.36, .08], [-.3, .3, -.4, .008]], [[.22, .62, -.26, .13], [.27, .48, -.36, .08], [.3, .3, -.4, .008]], [[0, .62, -.3, .15], [0, .44, -.41, .09], [.02, .24, -.44, .008]],
      [[-.37, .76, .02, .06], [-.4, .6, .07, .04], [-.385, .46, .1, .006]], [[.37, .76, .02, .06], [.4, .6, .07, .04], [.385, .46, .1, .006]],
    ].map(p => ({ d: lock(p), c: hair, k: .06 })),
  ];
  return P;
}

/* ---------- body, in sculpting space ---------- */
/* his emblem: a four-pointed crystal star */
const star = (x, y, s) => { x = abs(x) / s; y = abs(y) / s; return (Math.pow(x + 1e-9, .56) + Math.pow(y + 1e-9, .56) - 1) * s * .6; };
function topPaint(x, y, z, c, n) {
  const Y = y - HIP, a = abs(x); c.copy(BLACK).lerp(SOFT, ease(.1, .9, n[1] * .5 + n[2] * .4) * .5); let glow = 0;
  const side = ease(.262, .268, a + (Y - .6) * -.03) * ease(1.0, .985, Y); c.lerp(WHITE, side * ease(.3, .31, Y)); // white side panels
  c.lerp(ORANGE, line(a - .25 - (Y - .6) * .03, .016) * ease(.28, .3, Y) * ease(1.02, 1, Y)); // orange vertical accents
  c.lerp(GREY, side * line(Y - .66, .006) * .6); c.lerp(ORANGE, ease(.3, .285, Y));
  if (z > 0) { c.lerp(STEEL, line(x, .009) * ease(1.24, 1.22, Y)); c.lerp(SOFT, line(a - .1, .004) * ease(1.1, 1.08, Y) * ease(.34, .36, Y)); const s = star(x - .185, Y - .985, .115), k = ease(.012, .008, s); c.lerp(ORANGE, k); const i = ease(-.006, -.012, s); c.lerp(WHITE, i); glow = i * .15; }
  else c.lerp(ORANGE, line(Y - .5 + a * .5, .014) * ease(.24, .22, a));
  return glow;
}
export function bodyParts() {
  const J = JOINTS, jeans = (x, y, z, c, n) => {
    const s = Math.sign(x) || 1, lx = x * s - J.thigh[0]; c.copy(JEANS).lerp(WASH, ease(.2, 1, n[2]) * ease(1.35, 1.7, y) * ease(2.3, 2, y) * .5).lerp(K("#1c3260"), ease(.1, -.8, n[2]) * .4);
    c.lerp(K("#8fb0e6"), line(lx - .165 + abs(y - 1.8) * .02, .005) * (sin(y * 190) > -.2 ? .8 : .15) * ease(2.3, 2.25, y)); c.lerp(K("#1c3260"), line(sin(y * 21 + x * 9) * .5 + (y - 1.06) * 8, .08, .1) * ease(1.16, 1.1, y) * .5); return 0;
  };
  const arm = (x, y, z, c, n) => {
    const [, l, lz] = armLocal(abs(x), y, z, 1); // sleeve, bare arm, glove
    c.copy(BLACK).lerp(SOFT, ease(0, .9, n[1]) * .5); if (l > -.44) { c.lerp(ORANGE, line(l + .4, .018)); return 0; }
    c.copy(SKIN).lerp(BLUSH, ease(-.62, -.72, l) * ease(-.84, -.74, l) * .35); const g = ease(-1.02, -1.026, l); c.lerp(BLACK, g).lerp(SOFT, g * ease(0, .9, n[1]) * .5); c.lerp(CYAN, line(l + 1.1, .011)); c.lerp(STEEL, line(l + 1.2, .008)); return line(l + 1.1, .011) * .4;
  };
  const fingers = (x, y, z, c, n) => { const [, l] = armLocal(abs(x), y, z, 1); c.copy(BLACK).lerp(SOFT, ease(0, .9, n[1]) * .5); c.lerp(ORANGE, line(l + 1.6, .008)); c.lerp(SKIN, ease(-1.612, -1.616, l)); return 0; };
  const boot = (x, y, z, c, n) => {
    c.copy(BLACK).lerp(SOFT, ease(0, .9, n[2]) * .7); c.lerp(STEEL, line(sin(y * 26), .1, .05) * ease(.06, .1, z) * ease(.3, .34, y) * ease(.84, .8, y) * ease(.1, .06, abs(abs(x) - J.thigh[0]))); c.lerp(ORANGE, line(y - .9, .014)); c.lerp(GREY, ease(.075, .068, y)); c.lerp(ORANGE, line(y - .085, .01)); c.lerp(STEEL, line(z - .27 + y * .3, .006) * ease(.09, .1, y) * ease(.3, .28, y)); return 0;
  };
  const strap = [[-.36, 1.2, .16], [-.02, .78, .36], [.29, .3, .24]], at = t => strap[0].map((_, a) => (1 - t) ** 2 * strap[0][a] + 2 * t * (1 - t) * strap[1][a] + t * t * strap[2][a] + (a === 1 ? HIP : 0));
  const T = (a) => a.map(p => [p[0], p[1] + HIP, p[2], p[3]]), hand = -1.5;
  const palm = s => onArm((x, y, z) => egg(0, hand, 0, .056, .125, .09)(x, y, z), s);
  return [
    { d: egg(0, HIP - .02, 0, .315, .23, .235), c: jeans },
    { d: both(limb([[J.thigh[0], HIP - .1, 0, .185], [.2, 1.9, .02, .172], [.2, J.knee + .06, .01, .122], [.2, 1.02, -.02, .135]], .12)), c: jeans, k: .09 },
    { d: limb(T([[0, .2, 0, .25], [0, .58, .01, .275], [0, .95, 0, .3]]), .15), c: topPaint, k: .035 }, { d: egg(0, HIP + .94, .0, .44, .33, .26), c: topPaint, k: .16 }, { d: both(egg(.17, HIP + .99, .15, .19, .15, .125)), c: topPaint, k: .1 },
    { d: both(limb(T([[.04, 1.27, -.04, .12], [.42, 1.15, -.02, .125]]), .05)), c: topPaint, k: .1 },
    // arms: sleeve and skin in one piece, then gloves
    { on: "arm", d: bothArms(limb([[-.03, .02, 0, .15], [0, -.34, 0, .135], [0, -.72, 0, .105], [0, -.95, .005, .11], [0, -1.34, 0, .075]], .06)), c: arm, k: .08 },
    { on: "arm", d: bothArms(ring(-.41, 0, .137, .137, .02)), c: arm, k: .02 }, { on: "arm", d: bothArms(limb([[0, -1.03, 0, .112], [0, -1.34, 0, .09]], .04)), c: arm, k: .02 }, { on: "arm", d: bothArms(ring(-1.03, 0, .115, .115, .022)), c: arm, k: .015 },
    // white shoulder panels, edged in orange
    { on: "arm", d: both((x, y, z) => { const [a, l, q] = armLocal(x, y, z, 1); return max(egg(-.03, -.07, 0, .195, .24, .178)(a, l, q), -egg(-.03, -.08, 0, .15, .21, .14)(a, l, q), -(l + .21 + a * .12)) - .006; }), c: (x, y, z, c, n) => { const [a, l] = armLocal(abs(x), y, z, 1); c.copy(WHITE).lerp(GREY, line(l + .06, .006) * .7); c.lerp(ORANGE, ease(-.172, -.178, l + a * .12)); return 0; }, k: .008, crisp: true },
    { on: "arm", d: palm(1), c: fingers, k: .045 }, { on: "arm", d: palm(-1), c: fingers, k: .045 },
    // his left hand is open, his right curls around the grip
    ...[[-.062, .165], [-.021, .2], [.021, .19], [.06, .15]].map(([z, l]) => ({ on: "arm", d: onArm(limb([[0, hand - .09, z, .03], [.008, hand - .09 - l * .55, z * 1.2, .027], [.004, hand - .09 - l, z * 1.3, .022]], .02), 1), c: fingers, k: .02 })),
    ...[-.058, -.019, .02, .057].map(z => ({ on: "arm", d: onArm(limb([[0, hand - .09, z, .034], [.07, hand - .15, z, .034], [.125, hand - .07, z, .03]], .02), -1), c: (x, y, Z, c, n) => { const [a, l] = armLocal(x, y, Z, -1); c.copy(BLACK).lerp(SOFT, ease(0, .9, n[1]) * .4); c.lerp(SKIN, ease(.075, .08, abs(a))); return 0; }, k: .02 })),
    { on: "arm", d: onArm(limb([[0, hand + .04, .055, .036], [.02, hand - .05, .115, .031], [.03, hand - .13, .13, .024]], .02), 1), c: fingers, k: .025 }, { on: "arm", d: onArm(limb([[.03, hand + .03, .05, .036], [.09, hand - .03, .085, .032], [.13, hand - .05, .04, .026]], .02), -1), c: fingers, k: .025 },
    // wrist computer on his left arm
    { on: "arm", d: onArm(box(.095, -1.18, 0, .012, .095, .065, .018), 1), c: (x, y, z, c) => { const [a, l, q] = armLocal(x, y, z, 1), k = ease(.076, .072, abs(l + 1.18)) * ease(.05, .046, abs(q)) * ease(.114, .118, a); c.copy(STEEL).lerp(CYAN, k * (abs(((l + 1.18) * 24 % 1 + 1) % 1 - .5) < .36 ? 1 : .45)); return k * .5; }, k: .006, crisp: true },
    // high collar with an orange lining, and a short hood behind
    { d: (x, y, z) => { const Y = y - HIP - (z < 0 ? .03 : -.05 * ease(.0, .2, z)), r = hypot(x / 1.05, z + .01); return max(abs(r - .185 - (Y - 1.28) * .22) - .02, abs(Y - 1.35) - .1) - .014; }, c: (x, y, z, c) => { const r = hypot(x / 1.05, z + .01), Y = y - HIP; const inner = ease(.0, -.006, r - .185 - (Y - 1.28) * .22); c.copy(BLACK).lerp(ORANGE, max(inner, ease(1.435, 1.44, Y - (z < 0 ? .03 : -.05 * ease(0, .2, z))))); return 0; }, k: .012, crisp: true },
    { d: egg(0, HIP + 1.21, -.21, .27, .13, .13), c: (x, y, z, c, n) => { c.copy(ORANGE).lerp(DEEP, ease(.3, -.7, n[1])); return 0; }, k: .03, crisp: true },
    // belt
    { on: "belt", d: ring(HIP + .2, 0, .285, .255, .038), c: flat(K("#22242f")), k: .008, crisp: true }, { on: "belt", d: box(0, HIP + .2, .27, .055, .04, .012, .012), c: (x, y, z, c) => { c.copy(GREY).lerp(ORANGE, ease(.028, .025, max(abs(x), abs(y - HIP - .2) * 1.6))); return 0; }, k: .002, crisp: true }, { on: "belt", d: both(box(.25, HIP + .13, .1, .05, .07, .05, .02)), c: (x, y, z, c) => { c.copy(K("#22242f")).lerp(ORANGE, line(y - HIP - .15, .008)); return 0; }, k: .008, crisp: true },
    // the canister strap
    { d: limb([0, .17, .34, .5, .67, .84, 1].map(t => [...at(t), .032]), .03), c: flat(K("#22242f")), k: .006, crisp: true },
    ...[.2, .37, .54, .71].map(t => { const [x, y, z] = at(t); return { d: limb([[x - .045, y - .095, z + .055, .046], [x + .055, y + .1, z + .05, .046]], 0), c: (X, Y, Z, c) => { const q = (Y - y) * .9 + (X - x) * .46, k = ease(.078, .073, abs(q)); c.copy(GREY).lerp(BLUE, k); c.lerp(CYAN, k * ease(.03, -.05, q) * .8); c.lerp(WHITE, k * line(X - x - (Y - y) * .5 + .02, .007) * .8); return k * .35; }, k: .003, crisp: true }; }),
    // a slim backpack with a glowing tank
    { on: "pack", d: box(0, HIP + .84, -.32, .2, .25, .07, .045), c: (x, y, z, c, n) => { const Y = y - HIP; c.copy(K("#242a44")).lerp(ORANGE, ease(.165, .17, abs(x))); c.lerp(STEEL, line(Y - .98, .008)); c.lerp(CYAN, ease(.05, .046, hypot(x, Y - .72)) * ease(-.2, -.6, n[2])); return ease(.05, .046, hypot(x, Y - .72)) * ease(-.2, -.6, n[2]) * .4; }, k: .02, crisp: true },
    { on: "pack", d: both(limb([[.105, HIP + .7, -.47, .055], [.105, HIP + 1.06, -.45, .055]], 0)), c: (x, y, z, c) => { const k = ease(.13, .125, abs(y - HIP - .88)); c.copy(GREY).lerp(CYAN, k); return k * .45; }, k: .008, crisp: true },
    // knee pads, a thigh pouch, and tall boots
    { d: both(egg(.2, J.knee + .02, .075, .132, .2, .1)), c: (x, y, z, c, n) => { c.copy(BLACK).lerp(SOFT, ease(0, .9, n[1]) * .8); const k = line(y - J.knee - .05 + abs(abs(x) - .2) * .6, .013) * ease(.1, .13, z); c.lerp(CYAN, k); return k * .5; }, k: .008, crisp: true },
    { d: (x, y, z) => ring(1.86, .015, .185, .185, .022)(x + .2, y, z), c: flat(K("#22242f")), k: .006, crisp: true }, { on: "pouch", d: box(-.385, 1.8, .02, .025, .11, .085, .022), c: (x, y, z, c) => { c.copy(K("#22242f")).lerp(ORANGE, line(y - 1.85, .01)); return 0; }, k: .008, crisp: true },
    { d: both(limb([[.2, .92, -.015, .156], [.2, .66, -.03, .148], [.2, .28, -.01, .11]], .08)), c: boot, k: .014 }, { d: both((x, y, z) => ring(.925, -.015, .142, .142, .026)(x - .2, y, z)), c: boot, k: .018 },
    { d: both((x, y, z) => max(limb([[.2, .13, -.05, .125], [.205, .12, .14, .125], [.215, .075, .36, .1]], .08)(x, y, z), -y)), c: boot, k: .05 },
  ];
}
export const BODY_BOX = [[-1.95, -.03, -.62], [1.95, 4.05, .6]], HEAD_BOX = [[-.62, -.22, -.72], [.66, 1.56, .6]];

/* ---------- the blaster: grip at the origin, pointing along +z ---------- */
export function blasterParts() {
  const metal = (x, y, z, c, n) => { c.copy(GREY).lerp(STEEL, ease(.4, -.8, n[1])); c.lerp(BLACK, max(line(z - .2, .006), line(z - .52, .006))); return 0; }, shell = (x, y, z, c, n) => { c.copy(ORANGE).lerp(DEEP, ease(.3, -.6, n[1])); c.lerp(BLACK, line(z - .28, .005)); c.lerp(WHITE, line(z - .1, .014) * ease(.12, .14, y)); return 0; };
  return [
    { d: box(0, .1, .16, .06, .07, .34, .045), c: metal }, { d: limb([[0, .1, -.2, .1], [0, .12, -.34, .085]], .03), c: metal, k: .04 },
    { d: both((x, y, z) => max(box(.115, .13, .1, .012, .085, .3, .025)(x, y, z), z - .3 - (y - .1) * .8)), c: shell, k: .006, crisp: true }, // side shells
    { d: both(limb([[.095, .15, .42, .045], [.12, .17, .72, .042], [.1, .15, .96, .034]], .05)), c: (x, y, z, c, n) => { c.copy(GREY).lerp(STEEL, ease(.4, -.8, n[1])); c.lerp(ORANGE, ease(.8, .805, z)); return 0; }, k: .02 }, // twin rails
    { d: limb([[0, .13, .5, .05], [0, .13, .86, .04]], .02), c: flat(CYAN, .6), k: .004, crisp: true }, { d: limb([[0, .0, .48, .055], [0, -.02, .7, .04]], .03), c: metal, k: .03 },
    { d: (x, y, z) => { const r = hypot(x, y - .13); return max(abs(r - .13) - .018, abs(z - .5) - .035) - .012; }, c: shell, k: .01, crisp: true },
    { d: (x, y, z) => { const a = egg(0, .29, .06, .175, .12, .23)(x, y, z), b = egg(0, .385, .06, .14, .14, .185)(x, y, z); return max(a, -b); }, c: (x, y, z, c, n) => { c.copy(STEEL).lerp(ORANGE, ease(.325, .33, y)); return 0; }, k: .012, crisp: true }, // the slug rides here
    { d: limb([[0, .02, .0, .062], [0, -.12, -.03, .056], [0, -.22, -.055, .05]], .02), c: (x, y, z, c) => { c.copy(BLACK).lerp(SOFT, abs((y * 34 % 1 + 1) % 1 - .5) < .2 ? .9 : .2); return 0; }, k: .02 }, { d: limb([[0, .02, .12, .02], [0, -.07, .15, .018], [0, -.09, .06, .018]], .02), c: metal, k: .01 },
    { d: egg(0, .12, -.42, .075, .075, .09), c: (x, y, z, c) => { c.copy(CYAN); return .5; }, k: .008, crisp: true }, { d: both(gem([.12, .2, -.02], [.24, .33, -.3], .05, { n: 4, peak: .35 })), c: shell, k: .008, crisp: true },
  ];
}
export const BLASTER_BOX = [[-.32, -.34, -.56], [.32, .48, 1.04]];
