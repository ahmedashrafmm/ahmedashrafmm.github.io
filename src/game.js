/* The playable side of a cavern. Shifo walks in, loads his slug and launches it at three
   far-off crystals. The crystals float on one flat plane, so aiming is simple 2D distance.

   One round: aim > fly > hold > back > perch > toGun > aim. The first round starts with
   walk > greet > toHand > hand > toShoulder > turn, and the last one ends with home > done. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, IcosahedronGeometry, InstancedMesh, Line, LineBasicMaterial, Matrix4, Mesh, MeshBasicMaterial, Points, PointsMaterial, Quaternion, Euler, TorusGeometry, Vector3 } from "three";
import { Clay, V, clamp, mix, shard, smooth, toon } from "./sculpt.js";

const { sin, cos, hypot, min, max, atan2, exp, PI } = Math;
const EYE = 3.05, BACK = 14, HIT = 1.75; // camera height, how far away the crystals float, how close counts
const HAND = .3, PERCH = .27, LOADED = .21, FLYING = .8; // slug sizes along the way
const INTRO = ["walk", "greet", "toHand", "hand", "toShoulder", "turn"];

/* Where each crystal floats, from -1..1 across and up. Later caverns move more. */
const PATHS = [
  (j, t) => [[-.5, .16], [-.12, .52], [.56, .34]][j].map((v, a) => v + sin(t * .8 + j * 2 + a) * .03),
  (j, t) => [sin(t * (.6 + j * .12) + j * 2.1) * .6, [.2, .42, .64][j]],
  (j, t) => [cos(t * .5 + j * 2.09) * .26 + sin(t * .33) * .28, .4 + sin(t * .5 + j * 2.09) * .24],
  (j, t) => [cos(t * -.6 + j * 2.09) * .56, .42 + sin(t * -.6 + j * 2.09) * .22],
  (j, t) => [[-.44, 0, .44][j] + sin(t * .6) * .2, .4 + sin(t * 1.1 + j * 1.6) * .2],
  (j, t) => [[-.42, -.02, .45][j] + sin(t * .8 + j * 2) * .1, [.24, .56, .3][j] + cos(t + j) * .07],
];

export function createGame({ scene, cam, pets, hero, GAP, tex, glow, pop, kick, reduced, size }) {
  const root = new Group(); root.visible = false; scene.add(root); root.add(hero.root);
  const gemMat = toon("#fff6d0", .7), gemGeo = new Clay().add(shard(V(0, -.95, 0), V(0, .95, 0), .52, 6), (p, n, c) => { c.set("#ff9d1f").lerp(new Color("#ffe27a"), smooth(-.9, .9, p.y + n.x * .5)); return .1; }, { flat: true }); gemMat.fog = false;
  const crystals = [0, 1, 2].map(() => {
    const g = new Group(), body = gemGeo.mesh(gemMat), ring = new Mesh(new TorusGeometry(1.08, .055, 8, 40), new MeshBasicMaterial({ color: "#ffffff", transparent: true, fog: false })), halo = glow("#ffd873", 4.6, .5);
    g.add(halo, body, ring); root.add(g); return { g, body, ring, halo, x: 0, y: 0, alive: false, size: 0 };
  });
  // the dotted line that shows where the slug will go
  const DOTS = 18, dotPos = new BufferAttribute(new Float32Array(DOTS * 3), 3), dotGeo = new BufferGeometry(); dotGeo.setAttribute("position", dotPos);
  const dots = new Points(dotGeo, new PointsMaterial({ size: .5, map: tex, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, fog: false })); dots.frustumCulled = false; root.add(dots);
  // splinters
  const BITS = 78, bits = new InstancedMesh(new IcosahedronGeometry(.24, 0), new MeshBasicMaterial({ color: "#ffeeb0", fog: false }), BITS), life = Array.from({ length: BITS }, () => ({ t: 9, p: new Vector3(), v: new Vector3(), s: 1 })); bits.frustumCulled = false; root.add(bits);
  let bit = 0; const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), S3 = new Vector3();
  // lightning and copies
  const arcs = [0, 1, 2].map(() => { const l = new Line(new BufferGeometry(), new LineBasicMaterial({ color: "#c9f8ff", transparent: true, opacity: 0, fog: false, depthTest: false })); l.frustumCulled = false; root.add(l); return l; });
  const ghosts = [glow("#ff8fc8", 4, 0), glow("#7dffd0", 4, 0)]; root.add(...ghosts);

  let i = -1, on = false, k = 0, t = 0, phase = "off", p = 0, quick = 1, shot = null, frozen = 0, won = false, hooks = {}, aim = { x: 0, y: .3 }, yaw = 0, bye = -1, fit = 1, lift = 0, spoke = "", told = false;
  const dolly = new Vector3(), want = new Vector3(), from = new Vector3(), to = new Vector3(), tmp = new Vector3(), z0 = () => -(i + 1) * GAP;
  const dist = () => size().narrow ? 17 : 15, tan = Math.tan(cam.fov * PI / 360), shrink = () => size().narrow ? .8 : 1, reach = () => HIT * shrink(), side = () => 3.9 * shrink();
  const T = s => reduced ? .02 : s, spot = () => { const { W, H, narrow } = size(); return narrow ? [-.95, 1.2, .8] : [-min(4.3, tan * dist() * W / H * .58), 1.4, .92]; };
  /* half the visible width and height at the crystals' distance */
  const half = () => { const { W, H } = size(), hh = tan * (dist() + dolly.z + BACK); return [hh * W / H, hh]; };
  const aimed = () => { const [hw, hh] = half(); return [dolly.x + aim.x * hw, EYE + dolly.y + aim.y * hh]; };
  const float = (u, v) => { const { W, H, narrow } = size(), hh = tan * (dist() + BACK); return [u * min(hh * W / H * (narrow ? 1.1 : 1), 8.4) + (narrow ? .3 : 1.1), EYE + (narrow ? v * .8 : v) * min(hh, 7.6)]; };
  const chase = e => { const { P } = shot; return size().narrow ? [mix(1.05 * smooth(0, .3, e), P.x, smooth(.86, 1, e)), (P.y - EYE) * .75 * e, -17 * e] : [max(P.x * .45, -1.2) * e, (P.y - EYE) * .5 * e, -12.5 * e]; };
  const go = name => { phase = name; p = 0; };

  function enter(n, h) {
    if (i >= 0 && i !== n) settle();
    i = n; hooks = h; on = true; won = false; shot = null; frozen = 0; bye = -1; fit = 1; lift = 0; quick = h.first ? 1 : 1.45; root.visible = true; root.position.z = z0();
    crystals.forEach(c => { c.alive = true; c.size = 0; c.g.visible = false; }); aim = { x: .1, y: .3 }; const { W, H } = size();
    hero.root.visible = true; hero.root.scale.setScalar(spot()[2]); hero.root.position.set(-(tan * dist() * W / H + 1.8), 0, spot()[1]); yaw = PI / 2; hero.set("stand"); hero.update(0, true);
    phase = "off"; if (reduced) skip(); else go("walk");
  }
  /* put the slug back on its rock, calm */
  function settle() { const c = pets[i]; if (!c) return; if (c.powered) c.power(false); c.flash(0); c.squash = 0; c.root.position.set(0, .06, z0()); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); }
  function leave() { settle(); on = false; phase = "off"; shot = null; root.visible = false; i = -1; hooks.speak?.(""); }
  /* jump past the introduction */
  function skip() {
    if (!INTRO.includes(phase) && phase !== "off") return; hooks.speak?.(""); const [x, z] = spot(); hero.root.position.set(x, 0, z); hero.walk = 0; hero.set("aim"); yaw = facing().yaw; hero.update(0, true);
    const c = pets[i]; c.squash = 0; go("aim"); hooks.ready?.();
  }
  /* which way Shifo must turn to point at the aim point */
  function facing(x, y) { if (x === undefined) [x, y] = aimed(); const q = hero.root.position, dx = x - q.x, dz = -BACK - q.z; return { yaw: atan2(dx, dz) + (dx < 0 ? 2 * PI : 0) + .3, pitch: atan2(y - 3.5 * hero.root.scale.y, hypot(dx, dz)) }; }

  function burst(x, y) {
    for (let n = 0; n < 26; n++) { const b = life[bit = (bit + 1) % BITS], a = Math.random() * PI * 2, r = 3 + Math.random() * 7; b.t = 0; b.s = .5 + Math.random(); b.p.set(x, y, -BACK); b.v.set(cos(a) * r, sin(a) * r + 2, 1 + Math.random() * 8); }
  }
  const near = (P, r) => crystals.filter(c => c.alive && hypot(c.x - P.x, c.y - P.y) < r).sort((a, b) => hypot(a.x - P.x, a.y - P.y) - hypot(b.x - P.x, b.y - P.y));
  const POWER = {
    /* rams everything between itself and a little past the aim point */
    ferrok(P) { const sx = hero.root.position.x + .8, sy = 1.6, dx = (P.x - sx) * 1.35, dy = (P.y - sy) * 1.35, l = dx * dx + dy * dy || 1; return crystals.filter(c => { const q = clamp(((c.x - sx) * dx + (c.y - sy) * dy) / l); return hypot(c.x - sx - dx * q, c.y - sy - dy * q) < reach(); }); },
    chronix(P) { frozen = 5.5; return near(P, reach()); },
    voltip(P) {
      const hit = near(P, reach()).slice(0, 1); if (!hit.length) return hit;
      const next = near(hit[0], 7.4 * shrink())[1]; if (next) { hit.push(next); bolt(hit[0], next); } return hit;
    },
    embrik: P => near(P, 3 * shrink()),
    sonara: P => near(P, reach()).slice(0, 1),
    mirajinx: P => crystals.filter(c => [-1, 0, 1].some(s => hypot(c.x - P.x - s * side(), c.y - P.y) < reach())),
  };
  function bolt(a, b) { arcs.forEach(l => { const q = []; for (let n = 0; n <= 9; n++) { const e = n / 9, w = n % 9 ? 1.2 : 0; q.push(new Vector3(mix(a.x, b.x, e) + (Math.random() - .5) * w, mix(a.y, b.y, e) + (Math.random() - .5) * w, -BACK + .6)); } l.geometry.setFromPoints(q); l.material.opacity = 1; }); }

  function shoot() {
    if (!on) return false; if (INTRO.includes(phase)) { skip(); return false; } if (phase !== "aim" || won) return false;
    const [x, y] = aimed(), kind = pets[i].kind, P = { x, y };
    // aiming well counts at the moment of launch: the slug then chases that crystal
    shot = { P, kind, lock: near(P, reach() * (kind === "sonara" ? 2.4 : 1))[0] || null, big: false }; hero.at("muzzle", from); root.worldToLocal(from); shot.from = from.clone();
    hero.set("kick"); go("fly"); hooks.shoot?.(); kick(reduced ? 0 : .09); return true;
  }
  function land() {
    const { P, kind } = shot, got = POWER[kind](P).filter(c => c.alive);
    got.forEach(c => { c.alive = false; burst(c.x, c.y); });
    pop({ x: P.x, y: P.y - 1, z: z0() - BACK }, kind === "embrik" ? 11 : got.length ? 7 : 3.4); kick(reduced ? 0 : got.length ? .24 : .08);
    won = crystals.every(c => !c.alive); hooks.hit?.(got.map(c => crystals.indexOf(c)), won);
  }
  /* move the slug in a jump between two places he may be moving */
  function hop(c, q, a, sa, b, sb, high, turnA, turnB) {
    const e = smooth(0, 1, q), r = c.root; r.position.lerpVectors(a, b, e); r.position.y += sin(q * PI) * high; r.scale.setScalar(mix(sa, sb, e)); r.rotation.set(0, mix(turnA, turnB, e), 0); c.squash = q < .14 || q > .92 ? .7 : -.45;
  }
  const say = s => { if (s !== spoke) { spoke = s; hooks.speak?.(s); if (s) hero.talk = .9; } };

  /* called every frame; returns how far the camera has moved into its playing position */
  function update(dt) {
    k = reduced ? +on : clamp(k + (on ? dt : -dt) * 1.9); if (!on) { dolly.multiplyScalar(exp(-dt * 4)); return smooth(0, 1, k); }
    t += frozen > 0 ? 0 : dt; frozen = max(0, frozen - dt); const intro = INTRO.includes(phase); p += dt * (intro ? quick : 1);
    const c = pets[i], r = c.root, z = z0(), sc = shrink(), h = hero.root.position, [sx, sz] = spot(); want.set(0, 0, 0);
    crystals.forEach((q, j) => {
      const [x, y] = float(...PATHS[i](j, reduced ? j : t)); q.x = x; q.y = y;
      q.size += ((q.alive && phase !== "walk" ? 1 : 0) - q.size) * (1 - exp(-dt * (q.alive ? 5 : 40))); q.g.visible = q.size > .02 && q.alive;
      q.g.position.set(x, y, -BACK); q.g.scale.setScalar(q.size * sc * 1.35); q.body.rotation.y = t * .9 + j; q.ring.rotation.set(sin(t * .8 + j) * .5, cos(t * .6 + j) * .5, 0);
      q.ring.material.color.set(frozen > 0 ? "#8fe3ff" : "#ffffff"); q.halo.material.color.set(frozen > 0 ? "#8fe3ff" : "#ffd873");
    });

    /* Shifo first, so the slug can sit on him */
    const rate = s => 1 - exp(-dt * s); let face = yaw, pitch = 0;
    if (intro) want.set(size().narrow ? -.3 : sx * .42, -.7, size().narrow ? -2.4 : -3.6);
    if (phase === "walk") { const L = 1.5, q = min(1, p / L), x0 = -(tan * dist() * size().W / size().H + 1.8); h.x = mix(x0, sx, q); hero.walk = 1; hero.set("stand"); face = PI / 2; if (p >= L) { hero.walk = 0; go("greet"); } }
    else if (phase === "greet") { hero.walk *= exp(-dt * 12); face = .3; const G = 1.75; if (p < G * .74) { hero.set("wave"); if (p > .3) say(hooks.first ? "Hi, I'm Shifo!" : `Ready, ${hooks.who}?`); } else hero.set("offer"); if (p >= G) { say(""); go("toHand"); hooks.hup?.(); } }
    else if (phase === "toHand" || phase === "hand") { hero.walk = 0; face = .3; hero.set(phase === "hand" && p > .2 ? "lift" : "offer"); }
    else if (phase === "toShoulder") { face = .3; hero.set("lift"); }
    else if (phase === "done" || phase === "home") { // a wave, then off he goes
      if (phase === "done") { bye += dt; if (!told && bye > (reduced ? .4 : 1.7)) { told = true; hooks.home?.(); } } const cheer = phase === "home" || bye < .5; face = bye < 1.9 ? .3 : -PI / 2; hero.set(cheer ? "cheer" : bye < 1.9 ? "wave" : "stand"); hero.walk = bye > 2.05 ? 1 : 0;
      if (bye > .1 && bye < 1.9) say("Nice shooting!"); else if (bye >= 1.9) say(""); if (bye > 2.05) h.x -= dt * 3.4; if (reduced && bye > .4 || h.x < -(tan * dist() * size().W / size().H + 2.6)) hero.root.visible = false;
    } else { const f = shot && phase !== "aim" ? facing(shot.P.x, shot.P.y) : facing(); face = f.yaw; pitch = f.pitch; hero.set(phase === "fly" && p < .2 ? "kick" : phase === "turn" || phase === "perch" || phase === "toGun" ? "load" : "aim"); }
    yaw += (face - yaw) * (reduced ? 1 : rate(phase === "aim" ? 16 : 7)); hero.root.rotation.y = yaw; hero.pitch += (pitch - hero.pitch) * (reduced ? 1 : rate(14));
    if (size().narrow && phase !== "done") hero.root.visible = !(shot && dist() + dolly.z - h.z < 3.4); // the camera is passing him
    hero.look = phase === "aim" ? [0, .2] : [sin(t * .7) * .3, 0]; hero.update(dt); root.updateMatrixWorld(true);

    /* then the slug */
    const dirn = yaw - .3, seat = (n, s, turn) => { hero.at(n, r.position); r.scale.setScalar(s); r.rotation.set(0, turn, 0); }, big = spot()[2];
    if (phase === "walk" || phase === "greet") { r.position.set(0, .06, z); r.scale.setScalar(mix(1, .62, smooth(0, 1.6, phase === "walk" ? p * .5 : 1 + p))); r.rotation.set(0, -.5 * smooth(0, 1, phase === "walk" ? p : 1), 0); }
    else if (phase === "toHand") { const q = min(1, p / .6); from.set(0, .06, z); hop(c, q, from, .62, hero.at("palm", to), HAND * big, 1.25, -.5, .2); if (q >= 1) { c.squash = 0; hooks.pat?.(); go("hand"); } }
    else if (phase === "hand") { seat("palm", HAND * big, .2); c.squash = max(0, .5 - p * 2); if (p > .55) { go("toShoulder"); hooks.hup?.(); } }
    else if (phase === "toShoulder") { const q = min(1, p / .5); hop(c, q, hero.at("palm", from), HAND * big, hero.at("shoulder", to), PERCH * big, .4, .2, .4); if (q >= 1) { hooks.pat?.(); go("turn"); } }
    else if (phase === "turn" || phase === "perch") { seat("shoulder", PERCH * big, phase === "turn" ? yaw : mix(.2, dirn, smooth(0, .3, p))); c.squash = max(0, .6 - p * 2.4); if (p > T(phase === "turn" ? .6 : .42)) { go("toGun"); hooks.hup?.(); } }
    else if (phase === "toGun") { const q = min(1, p / T(.5)); hop(c, q, hero.at("shoulder", from), PERCH * big, hero.at("cradle", to), LOADED * big, .7, dirn, dirn); if (q >= 1) { c.squash = 0; hooks.click?.(); shot = null; go("aim"); hooks.ready?.(); } }
    else if (phase === "aim") { seat("cradle", LOADED * big, dirn); c.squash = 0; }
    else if (phase === "fly") {
      const s = shot, q = min(1, p / T(1.5)), e = q * (.32 + .68 * q), w = sin(q * PI) * (size().narrow ? .4 : 1); if (s.lock?.alive) { s.P.x = s.lock.x; s.P.y = s.lock.y; }
      r.position.set(mix(s.from.x, s.P.x, e) + sin(q * PI * 2) * w * 1.3, mix(s.from.y - .2, s.P.y - (s.big ? .35 : .9), e) + w * 1.25 + cos(q * PI * 3) * w * .35, z + mix(s.from.z, -BACK, e));
      if (!s.big && q > .24) { s.big = true; c.squash = 0; c.power(true); hooks.flash?.(); pop({ x: r.position.x, y: r.position.y - 1, z: r.position.z }, 2.4); }
      if (s.big) { const g = smooth(.24, .4, q); c.flash(1 - smooth(.24, .42, q)); r.scale.setScalar(mix(.34, FLYING, g)); r.rotation.set(-cos(q * PI) * .25, PI - cos(q * PI * 2) * w * .5, sin(q * PI * 2) * -.7 + smooth(.5, .85, q) * PI * 2); }
      else { r.scale.setScalar(mix(LOADED * big, .34, q / .24)); c.squash = -1; r.rotation.set(-1.2, PI, q * 40); }
      if (s.kind === "mirajinx") ghosts.forEach((g, n) => { g.position.set(r.position.x + (n ? 1 : -1) * side() * smooth(.3, 1, q), r.position.y + .6, r.position.z - z); g.material.opacity = smooth(.3, .5, q); });
      want.set(...chase(smooth(.06, .7, q))); if (q >= 1) { land(); go("hold"); }
    } else if (phase === "hold") { c.flash(0); want.set(...chase(1)); r.rotation.x = -.4 * sin(min(1, p / .3) * PI); if (p > (reduced ? .7 : .3)) go(won ? "home" : "back"); }
    else if (phase === "back") { // home to his shoulder
      const s = shot, q = min(1, p / T(1.25)), e = smooth(0, 1, q), w = sin(q * PI); hero.at("shoulder", to); r.position.set(mix(s.P.x, to.x, e) - w * sin(q * PI * 2) * 1.2, mix(s.P.y - .35, to.y, e) + w * 1.1, mix(z - BACK, to.z, e)); r.rotation.set(0, PI * (1 - smooth(0, .3, q)), sin(q * PI * 2) * .6);
      if (q < .86) r.scale.setScalar(mix(FLYING, .36, smooth(.35, .86, q))); else { if (c.powered) { c.power(false); pop({ x: r.position.x, y: r.position.y - 1, z: r.position.z }, 1.2); } r.scale.setScalar(mix(.36, PERCH * big, (q - .86) / .14)); r.rotation.z = 0; }
      if (q >= 1) { c.power(false); hooks.hup?.(); hooks.pat?.(); go("perch"); }
    } else if (phase === "home") { // all done: back to the rock, calm again
      const s = shot, q = min(1, p / T(1.5)), e = smooth(0, 1, q), w = sin(q * PI); r.position.set(mix(s.P.x, 0, e) + w * sin(q * PI * 2) * 1.4, mix(s.P.y - .35, .06, e) + w * 1.6, z - BACK * (1 - e)); r.rotation.set(0, PI * (1 - smooth(0, .3, q)), sin(q * PI * 2) * .6); r.scale.setScalar(FLYING);
      if (q > .84 && c.powered) { c.power(false); pop({ x: r.position.x, y: r.position.y, z: r.position.z }, 2.6); } if (!c.powered) { r.scale.setScalar(mix(FLYING, 1, (q - .84) / .16)); r.rotation.z = 0; }
      if (q >= 1) { shot = null; bye = 0; settle(); c.hop = 1; hooks.hup?.(); told = false; go("done"); }
    } else if (phase === "done") { r.position.set(0, .06, z); r.scale.setScalar(r.scale.x + (fit - r.scale.x) * rate(6)); r.rotation.set(0, 0, 0); }

    // aiming dots
    dots.visible = phase === "aim"; if (dots.visible) { const [x, y] = aimed(); hero.at("muzzle", tmp); root.worldToLocal(tmp); for (let n = 0; n < DOTS; n++) { const q = (n + 1 + (reduced ? 0 : t * 2 % 1)) / (DOTS + 1); dotPos.setXYZ(n, mix(tmp.x, x, q), mix(tmp.y, y, q) + sin(q * PI) * .7, mix(tmp.z, -BACK + .4, q)); } dotPos.needsUpdate = true; }
    if (phase !== "fly") ghosts.forEach(g => g.material.opacity *= .8); arcs.forEach(l => l.material.opacity *= .88);
    life.forEach((b, n) => { b.t += dt; const a = max(0, 1 - b.t / .9); if (a > 0) { b.v.y -= dt * 14; b.p.addScaledVector(b.v, dt); } Q.setFromEuler(E.set(b.t * 7 + n, b.t * 5, n)); bits.setMatrixAt(n, M.compose(b.p, Q, S3.setScalar(a * b.s * sc))); }); bits.instanceMatrix.needsUpdate = true;
    if (reduced) dolly.set(0, 0, 0); else dolly.lerp(want, rate(phase === "aim" ? 6 : phase === "fly" ? 7 : phase === "back" || phase === "home" ? 4.5 : 3));
    return smooth(0, 1, k);
  }
  return {
    enter, leave, shoot, skip, update, EYE, dist, dolly,
    aimAt(x, y) { aim.x = x; aim.y = y; }, get on() { return on; }, get at() { return i; }, get busy() { return on && phase !== "aim" && phase !== "done"; }, get phase() { return phase; }, get lift() { return phase === "done" ? lift : 0; },
    /* make room for the results card: lift the slug above it, smaller if space is tight */
    rest(cardTop, roof) { const { H } = size(), px = H / (2 * tan * dist()), feet = H / 2 - (EYE - .06) * px, room = H - cardTop - 20 - roof; lift = max(0, cardTop + 20 - feet); fit = clamp(room / (3.2 * px), .3, 1); },
    /* where Shifo's speech bubble goes, in pixels */
    crown() { const { W, H } = size(); hero.at("crown", tmp); tmp.x += .72 * hero.root.scale.x; tmp.project(cam); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H - 74]; },
    /* for tests: where the crystals are, in the same -1..1 screen units as aimAt */
    where: () => crystals.map(c => { const [hw, hh] = half(); return c.alive && [(c.x - dolly.x) / hw, (c.y - EYE - dolly.y) / hh]; }),
  };
}
