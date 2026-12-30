/* The cavern world behind the page: one tunnel, eight stops, one camera. */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, PointLight, Points, PointsMaterial, RingGeometry, Scene, DoubleSide,
  Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer, CylinderGeometry, SphereGeometry,
} from "three";
import { Creature, GLOW, stored } from "./creatures.js";
import { createGame } from "./game.js";
import { Shifo } from "./shifo.js";
import { Clay, V, ball, clamp, mix, rng, shard, smooth, spike, stone, toon } from "./sculpt.js";

const GAP = 34;
const ORDER = ["ferrok", "chronix", "embrik", "sonara", "mirajinx", "voltip"];
/* which scenery each stop uses; the scenery itself is numbered by slug: iron, ice, lightning, magma, sound, illusion */
const SCENE = [0, 1, 2, 4, 5, 6, 3, 7];
/* accent, rock, fog for each stop: the gate, six caverns, the core */
const LOOKS = [
  ["#5ff5d0", "#1d4a50", "#0a2b33"], ["#5cffe6", "#2a5650", "#0a3433"], ["#9fe9ff", "#2c4f86", "#0d2b58"], ["#ffd84a", "#5a4636", "#3a2412"],
  ["#ff6a14", "#4a2a28", "#3d1210"], ["#c77dff", "#402f72", "#241250"], ["#ff6fae", "#5a2a58", "#3c1038"], ["#7dffcf", "#1f5a5c", "#0b3a3c"],
].map(a => a.map(c => new Color(c)));
const MOOD = SCENE.map(i => LOOKS[i]);

function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [s, a] of [[0, 1], [.2, .6], [.5, .18], [1, 0]]) g.addColorStop(s, `rgba(255,255,255,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new CanvasTexture(c);
}

function tunnel() {
  const rings = 210, ring = 40, z0 = 46, len = 46 + GAP * 7 + 40, P = [], C = [], I = [], R = rng(7), c = new Color();
  for (let i = 0; i <= rings; i++) {
    const z = z0 - i / rings * len, s = clamp(-z / GAP, 0, 7), near = Math.abs(s - Math.round(s)), wide = 1 - smooth(.18, .5, near), m = MOOD[Math.round(s)];
    for (let j = 0; j < ring; j++) {
      const a = j / ring * Math.PI * 2, r = mix(6.2, 11.5, z > 0 ? 1 : wide) * (1 + .16 * Math.sin(a * 3 + z * .31) + .1 * Math.sin(a * 5 - z * .53)) + R() * 1.5;
      const x = Math.cos(a) * r * 1.25, y = Math.sin(a) * r * .86 + 3.4;
      P.push(x, y < 0 ? Math.max(y * .16 - .25, -1.4) + R() * .32 : y, z + R() * .7);
      c.copy(m[1]).lerp(m[0], y < .4 ? .1 : .03 + R() * .07).multiplyScalar(.75 + R() * .45); C.push(c.r, c.g, c.b);
      if (i < rings) { const k = i * ring + j, l = i * ring + (j + 1) % ring; I.push(k, k + ring, l, l, k + ring, l + ring); }
    }
  }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setAttribute("color", new BufferAttribute(new Float32Array(C), 3)); g.setIndex(I);
  return new Mesh(g, new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide }));
}

/* Rocks, crystals and glowing plants that give each cavern its own character. */
function dress(i) {
  const c = new Clay(), R = rng(i * 91 + 5), [bright, rock] = LOOKS[i], acc = bright.clone().multiplyScalar(.5), A = "#" + acc.getHexString(), dark = "#" + rock.clone().multiplyScalar(.7).getHexString(), lite = "#" + rock.clone().lerp(acc, .08).getHexString();
  const rand = (a, b) => a + R() * (b - a), G = { flat: true };
  const cluster = (x, z, s, n = 5) => { for (let k = 0; k < n; k++) { const a = rand(-.55, .55), h = s * rand(.6, 1.5); c.add(shard(V(x + a * s * .7, -.3, z + rand(-.3, .3)), V(x + a * s * 1.7, h, z + rand(-.5, .5) * s), s * rand(.12, .23), 5), k % 2 ? A : "#" + acc.clone().lerp(new Color("#fff"), .16).getHexString(), { glow: .3, flat: true }); } };
  if (i && i < 7) { // the ledge its creature stands on
    c.add(stone(0, -.52, 0, 2.5, i + 2, 1, .26, .85), lite, G); c.add(stone(.3, -1.1, -.2, 3.3, i + 20, 1, .3, .95), dark, G);
  }
  for (const s of [-1, 1]) {
    cluster(s * rand(4.6, 5.6), rand(-4, -2), 1.5); cluster(s * rand(6.6, 7.8), rand(-2.5, -1), 1.1, 4); cluster(s * rand(3.4, 4.6), rand(-9, -7), 1.9, 6);
    for (let k = 0; k < 3; k++) c.add(stone(s * rand(i ? 4 : 7.5, i ? 9 : 11), 0, rand(-11, i ? 3 : -3), rand(.7, 1.6), k + i * 7, 1, .8, 1), k ? dark : lite, G);
    for (let k = 0; k < 4; k++) { const x = s * rand(1.5, 9), z = rand(-12, 3), h = rand(1.6, 4.4); c.add(spike([V(x, 13, z), V(x + .15, 12 - h * .6, z), V(x, 10.6 - h, z)], rand(.6, 1.1), { ring: 6, segs: 3 }), k % 2 ? dark : lite, G); }
    if (i < 2 || i > 5) for (let k = 0; k < 4; k++) { // glowcaps
      const x = s * rand(3.4, 6.2), z = rand(-5, 1.5), h = rand(.5, 1.5); c.add(spike([V(x, -.4, z), V(x + .08, h * .6, z), V(x + s * .1, h * 1.5, z)], .13, { segs: 5, ring: 7 }), "#d8efe2");
      c.add(new SphereGeometry(h * .42, 14, 7, 0, Math.PI * 2, 0, 1.75).scale(1, .72, 1).translate(x + s * .06, h, z), A, { glow: .65 });
    }
  }
  if (i === 1) for (const [x, z, r] of [[-7.5, -12, 2], [5.6, -9, 2.6]]) for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; if (!k) c.add(new TorusGeometry(r, .34, 7, 30).translate(x, r * .6, z), "#b56c34"); c.add(stone(x + Math.cos(a) * r * 1.2, r * .6 + Math.sin(a) * r * 1.2, z, .42, k), "#c77b3f", G); }
  if (i === 2) for (let k = 0; k < 12; k++) { const a = (k / 12 - .5) * Math.PI * 1.9 + Math.PI / 2; c.add(shard(V(Math.cos(a) * 4.6, 3 + Math.sin(a) * 4.6, -8), V(Math.cos(a) * (k % 3 ? 6 : 7.4), 3 + Math.sin(a) * (k % 3 ? 6 : 7.4), -8.4), .32), "#6fb6e0", { glow: .3, flat: true }); }
  if (i === 3) for (let k = 0; k < 16; k++) { const x = (k % 2 ? 1 : -1) * rand(4.4, 8), h = rand(1, 5.5); c.add(new CylinderGeometry(.62, .7, h, 6).translate(x, h / 2 - .6, rand(-10, -4)), k % 3 ? dark : lite, G); }
  if (i === 4) { c.add(new CylinderGeometry(4.6, 4.6, .1, 26).scale(1.5, 1, .8).translate(0, -.72, -5.5), "#ff7a1a", { glow: .9 }); for (let k = 0; k < 9; k++) c.add(stone(rand(-6, 6), -.7, rand(-9, -3), rand(.4, .9), k, 1.3, .35, 1), "#1f1518", G); }
  if (i === 5) for (let k = 0; k < 5; k++) c.add(new TorusGeometry(3.4 + k * .95, .1 + k * .02, 7, 56, Math.PI * 1.25).rotateZ(-Math.PI * .125).translate(0, 2.2, -5 - k * 1.6), k % 2 ? "#ffa3dc" : A, { glow: .5 });
  if (i === 6) for (let k = 0; k < 16; k++) { const x = (k % 2 ? 1 : -1) * rand(4.6, 8.4), y = rand(3.6, 8), z = rand(-11, -5); c.add(shard(V(x, y - .7, z), V(x + rand(-.4, .4), y + .8, z), rand(.2, .5), 4), k % 2 ? "#6dffc4" : A, { glow: .5, flat: true }); }
  if (i === 7) { c.add(shard(V(0, -1, -9), V(0, 9.4, -9), 1.9, 7), A, { glow: .55, flat: true }); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, h = rand(1.6, 4.4); c.add(shard(V(Math.cos(a) * 2, -.8, -9 + Math.sin(a) * 1.6), V(Math.cos(a) * 4.4, h, -9 + Math.sin(a) * 3), .5), k % 2 ? "#7fcdb4" : A, { glow: .3, flat: true }); } }
  return c;
}

const breathe = () => new Promise(r => setTimeout(r)); // lets the page respond between heavy steps

export async function createWorld(canvas, { reduced = false } = {}) {
  const gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  gl.outputColorSpace = SRGBColorSpace;
  const scene = new Scene(), cam = new PerspectiveCamera(32, 1, .1, 90);
  scene.fog = new Fog("#0a2b33", 12, 46); scene.background = new Color("#0a2b33");
  const sky = new HemisphereLight("#e6fbff", "#24404c", 1.35), key = new DirectionalLight("#fff0d6", 2.3), rim = new PointLight("#fff", 90, 26, 1.6);
  key.position.set(3, 6, 8); scene.add(sky, key, key.target, rim);
  scene.add(tunnel()); await breathe();

  const mats = [], stops = []; for (let i = 0; i < MOOD.length; i++) { stops.push((() => { const m = toon("#" + MOOD[i][0].getHexString(), .12); mats.push(m); const g = dress(SCENE[i]).mesh(m, false); g.position.z = -i * GAP; scene.add(g); return g; })()); await breathe(); }
  const tex = glowTexture(), glow = (c, s, o) => { const p = new Sprite(new SpriteMaterial({ map: tex, color: c, transparent: true, opacity: o, blending: AdditiveBlending, depthWrite: false, fog: false })); p.scale.setScalar(s); return p; };
  MOOD.forEach((m, i) => { const g = glow(m[0], i % 7 ? 15 : 30, i % 7 ? .42 : .5); g.position.set(0, i ? 2.4 : 5, -i * GAP - (i % 7 ? 3.5 : 14)); scene.add(g); });

  // drifting motes
  const N = 260, mp = new Float32Array(N * 3), R = rng(3);
  for (let i = 0; i < N; i++) mp.set([(R() - .5) * 20, R() * 9 - .5, -R() * 30 + 8], i * 3);
  const mg = new BufferGeometry(); mg.setAttribute("position", new BufferAttribute(mp, 3));
  const motes = new Points(mg, new PointsMaterial({ size: .16, map: tex, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: .85, fog: false })); motes.frustumCulled = false; scene.add(motes);

  const line = []; for (const k of ORDER) { const c = new Creature(k); scene.add(c.root); line.push(c); await breathe(); }
  const pets = ORDER.map((k, i) => { const c = new Creature(k); c.root.position.set(0, .06, -(i + 1) * GAP); scene.add(c.root); return c; });
  const flock = []; // the finale, filled in when it comes near

  const ringMat = new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false });
  const shock = new Mesh(new RingGeometry(.82, 1, 56), ringMat), burst = glow("#fff", 1, 0); shock.visible = false; scene.add(shock, burst);

  let W = 1, H = 1, dpr = 1, narrow = false, s = 0, target = 0, first = true, shake = 0, off = { x: 0, y: 0 }, mouse = { x: 0, y: 0 }, act = null, sides = [];
  const tmp = new Color(), v3 = new Vector3();

  const shelf = new Clay().add(stone(0, 3.02, -.7, 4.6, 4, 1, .16, .4), "#1b4a50", { flat: true }).add(stone(.4, 2.1, -1.6, 4, 9, 1, .34, .4), "#123a41", { flat: true }).mesh(mats[0], false); scene.add(shelf);
  function layout() {
    shelf.visible = narrow;
    line.forEach((c, i) => {
      if (narrow) { const row = i / 3 | 0; c.root.position.set((i % 3 - 1) * 16.3 * W / H / 3.08, row ? 0 : 3.75, row ? 1.5 : -.5); }
      else { const x = i - 2.5; c.root.position.set(x * 2.36, .1, -Math.abs(x) * -.42 - .6); }
      c.root.rotation.y = narrow ? 0 : -(i - 2.5) * .1;
    });
  }
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight; narrow = W / H < .95;
    dpr = Math.min(devicePixelRatio || 1, narrow ? 1.6 : 1.75) * quality; gl.setPixelRatio(dpr); gl.setSize(W, H, false);
    cam.aspect = W / H; layout(); first = true;
  }
  let quality = 1;

  /* Fire a creature: crouch, shoot off, transform at 100 mph, roar back. */
  function launch(i, onSpeed, onDone) {
    const c = pets[i]; if (act) return; c.grow();
    if (reduced) { c.power(true); pose(c, i, 1); onSpeed(100); onDone(); return; }
    act = { c, i, t: 0, onSpeed, onDone, hit: false };
  }
  const pose = (c, i, k) => { c.root.position.set(0, mix(.06, 1.45, k), -(i + 1) * GAP + k * .2); c.root.scale.setScalar(mix(1, narrow ? .62 : .8, k)); c.root.rotation.set(0, 0, 0); };
  function recall(i) { const c = pets[i]; if (act || !c.powered) return; c.power(false); pose(c, i, 0); c.hop = reduced ? 0 : 1; pop(c.root.position, 2.2, GLOW[c.kind]); }
  let popT = 9, popS = 1;
  function pop(p, size, color) { if (reduced) return; shock.position.copy(p); shock.position.y += 1; burst.position.copy(shock.position); shock.visible = true; popT = 0; popS = size; ringMat.color.set(color); burst.material.color.set(color); }

  function runLaunch(dt) {
    const a = act, { c, i } = a, r = c.root, z = -(i + 1) * GAP; a.t += dt;
    const t = a.t;
    if (t < .42) { c.squash = Math.sin(t / .42 * Math.PI / 2); a.onSpeed(0); }
    else if (t < 1.3) {
      const k = (t - .42) / .88, e = k * k; c.squash = -k * 1.2;
      r.position.set(Math.sin(k * 5) * .5 * k, .06 + Math.sin(k * 2.2) * 2.3, z - e * 19); r.rotation.set(-k * 1.2, 0, k * k * 14); a.onSpeed(Math.min(99, k * 100)); shake = k * .05;
    } else if (!a.hit) { a.hit = true; c.squash = 0; c.power(true); c.flash(1); a.onSpeed(100); pop(r.position, 9, GLOW[c.kind]); shake = .3; }
    else if (t < 2.5) {
      const k = clamp((t - 1.3) / 1.2), e = 1 - (1 - k) ** 3, over = Math.sin(k * Math.PI);
      c.flash(1 - smooth(0, .35, k)); r.position.set(Math.sin(k * Math.PI * 1.5) * 2.4 * (1 - k), mix(2, 1.45, e) + over * .5, mix(z - 19, z + .2, e) + over * 2.6);
      r.scale.setScalar(mix(1, narrow ? .62 : .8, k)); r.rotation.set(0, Math.sin(k * 5) * .5 * (1 - k), (1 - e) * 6.3); shake = Math.max(shake, .06 * over);
    } else { pose(c, i, 1); c.flash(0); act = null; a.onDone(); }
  }

  // the game waits for Shifo, who arrives with the last of the page
  let game = { on: false, busy: false, lift: 0, EYE: 3, dist: () => 15, dolly: { x: 0, y: 0, z: 0 }, update: () => 0 };
  const makeGame = model => game = createGame({ scene, cam, pets, hero: new Shifo(model), GAP, tex, glow, reduced, size: () => ({ W, H, narrow }), kick: v => shake = v, pop: (p, size) => pop(p, size, GLOW[ORDER[game.at]]) });
  let time = 0;
  function frame(dt) {
    const real = Math.min(dt, .2); dt = Math.min(dt, .05); time += dt;
    s = first || reduced ? target : s + (target - s) * (1 - Math.exp(-dt * (game.on ? 3.2 : 6)));
    const play = game.update(dt); // 0 on the page, 1 in the game
    if (Math.abs(s - target) < .0005) s = target;
    const a = clamp(Math.floor(s), 0, 6), f = s - a, hero = 1 - smooth(0, .5, s), core = smooth(6.4, 7, s);
    [scene.fog.color, rim.color, motes.material.color].forEach((c, k) => c.copy(MOOD[a][k ? 0 : 2]).lerp(MOOD[a + 1][k ? 0 : 2], f));
    scene.background.copy(scene.fog.color);
    // camera and framing
    const dist = narrow ? mix(14, 28.5, hero) : mix(9.8, 17, hero) * clamp(1.62 / cam.aspect, .92, 1.5), d2 = mix(mix(dist, narrow ? 24 : 16, core), game.dist() + game.dolly.z, play);
    scene.fog.near = d2 + 3; scene.fog.far = d2 + 36;
    shake = Math.max(0, shake - dt * .45); const q = reduced ? 0 : shake;
    cam.position.set(Math.sin(s * 2.4) * .5 * Math.sin(f * Math.PI) + mouse.x * .35 * (1 - play) + game.dolly.x * play + (Math.random() - .5) * q, mix(mix(1.75, 2.6, Math.max(hero, core)), game.EYE + game.dolly.y, play) + mouse.y * .18 * (1 - play) + (Math.random() - .5) * q, -s * GAP + d2);
    cam.lookAt(mouse.x * .12 * (1 - play) + game.dolly.x * play, mix(mix(1.45, 2.1, Math.max(hero, core)), game.EYE + game.dolly.y, play), -s * GAP - 20 * play);
    const near = clamp(Math.round(s), 0, 7), side = near > 0 && near < 7 && !game.on ? (sides[near - 1] || 1) : 0;
    const wx = narrow ? 0 : side * W * .215, wy = game.on ? game.lift : narrow ? (side ? H * .25 : near ? H * .1 : -H * .27) : near === 0 ? -H * .185 : near === 7 ? 0 : 0;
    const e = first ? 1 : 1 - Math.exp(-dt * 5); off.x += (wx - off.x) * e; off.y += (wy - off.y) * e;
    cam.setViewOffset(W, H, -off.x, off.y, W, H);
    first = false;
    rim.position.set(2.4, 4.2, -s * GAP - 3); key.position.set(3, 7, -s * GAP + 9); key.target.position.set(0, 1, -s * GAP);
    motes.position.set(Math.sin(time * .1) * .8, Math.sin(time * .23) * .4, -s * GAP);
    stops.forEach((g, i) => g.visible = Math.abs(i - s) < 1.45);

    const upd = (c, on) => { c.root.visible = on; if (on) { c.look.x += (mouse.x - c.look.x) * .08; c.look.y += (mouse.y - c.look.y) * .08; c.update(reduced ? .8 : time, dt); } };
    line.forEach(c => upd(c, s < .75));
    if (act) runLaunch(real);
    pets.forEach((c, i) => upd(c, Math.abs(i + 1 - s) < .85));
    if (s > 5.7 && !flock.length && stored("fast")) ORDER.forEach(k => { const c = new Creature(k); c.power(true); c.root.scale.setScalar(.62); scene.add(c.root); flock.push(c); });
    flock.forEach((c, i) => { // circle the core crystal clockwise on screen, heads first
      const g = (reduced ? 0 : time * -.32) + i / 6 * Math.PI * 2; upd(c, s > 6.1);
      c.root.position.set(Math.cos(g) * (narrow ? 4 : 7.6), 3.6 + Math.sin(g * 2 + i) * .9 + (narrow ? 1 : 0), -7 * GAP - 9 + Math.sin(g) * 6.4); c.root.rotation.y = -g + Math.PI; c.root.rotation.z = .25;
    });
    if (popT < .7) { popT += dt; const k = popT / .7; shock.scale.setScalar(popS * (.15 + k ** .5)); shock.lookAt(cam.position); ringMat.opacity = 1 - k; burst.scale.setScalar(popS * 2.4 * (1 - k * .4)); burst.material.opacity = (1 - k) ** 2; } else { shock.visible = false; burst.material.opacity = 0; }
    gl.render(scene, cam);
  }
  /* On slow devices, trade a little sharpness for smoothness, but only if it actually helps. */
  let sum = 0, count = 0, before = 0, tuned = false;
  function pace(ms) {
    if (tuned || act || game.busy) return; sum += ms; if (++count < 45) return;
    const avg = sum / count; sum = count = 0;
    const set = q => { quality = q; const keep = { ...off }; resize(); off = keep; first = false; };
    if (before && avg > before * .88) { set(1); tuned = true; } else if (avg > 24 && quality > .55) { before = avg; set(quality * .8); } else if (avg <= 24) before = 0;
  }

  resize();
  return {
    frame, pace, resize, launch, recall, makeGame, get game() { return game; },
    async warm() { await gl.compileAsync(scene, cam); },
    grow(i) { pets[i].grow(); },
    go(v) { target = v; }, get at() { return s; }, get busy() { return !!act; }, get settled() { return s === target; },
    aim(x, y) { mouse.x = x; mouse.y = y; }, setSides(a) { sides = a; }, poke(i) { if (line[i].hop <= 0) line[i].hop = 1; },
    powered: i => pets[i].powered,
    /* Where each line-up creature is on screen, so real links can sit over them. */
    spots() { return line.map(c => { const p = c.root.position, foot = v3.set(p.x, p.y - .1, p.z).project(cam).clone(), top = v3.set(p.x, p.y + 2.9, p.z).project(cam); const y = v => (1 - v.y) / 2 * H; return { x: (foot.x + 1) / 2 * W, y: y(foot), h: y(foot) - y(top) }; }); },
    stats: () => ({ calls: gl.info.render.calls, tris: gl.info.render.triangles, dpr, quality }),
  };
}
