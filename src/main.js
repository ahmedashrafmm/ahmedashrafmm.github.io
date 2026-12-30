/* Page behaviour. The page is complete without this file; this adds the 3D world,
   the launches, sound and the skill canisters. This folder, three.js and
   the stored slugs are packed into the last <script> of index.html, so the page works however it is opened.
   After editing src/, rebuild with: npm i esbuild three@0.188.0 && node src/pack.mjs */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, root = document.documentElement;

/* ---------- sound: only launches make noise, and the header button mutes it ---------- */
import transformSound from "../assets/transform.mp3";
import { createPlay } from "./play.js";
let ac = null, soundOn = true, blastData = null;
fetch(transformSound).then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b)).then(d => blastData = d).catch(e => console.warn("No transform sound:", e));
/* browsers only allow sound after a click */
function wake() {
  if (!soundOn) return;
  ac ||= new AudioContext();
  if (ac.state === "suspended") ac.resume();
}
addEventListener("click", wake, true);
let ringing = null, ringGain = null;
function blast() {
  if (!soundOn || !blastData) return;
  ringing?.stop(); const s = ringing = ac.createBufferSource(), g = ac.createGain(); s.buffer = blastData; g.gain.value = .6; ringGain = g.gain; s.connect(g).connect(ac.destination); s.start();
}
function tone(a, b, len, type = "triangle", delay = 0, vol = .1) {
  if (!soundOn || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
function whoosh(delay, len, from, to) {
  if (!soundOn || !ac) return;
  const n = ac.sampleRate * len | 0, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0), t = ac.currentTime + delay;
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(i / n * Math.PI);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; f.type = "bandpass"; f.Q.value = 1.2;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.value = .35; s.connect(f).connect(g).connect(ac.destination); s.start(t);
}
$("#sound").onclick = e => { soundOn = !soundOn; e.currentTarget.setAttribute("aria-pressed", soundOn); if (soundOn) { wake(); tone(420, 840, .15); } else ac?.suspend(); };

/* Breaking crystal: a sharp crack, then ringing splinters. The launch sound ducks so it can be heard. */
function shatter(n) {
  if (!soundOn || !ac) return;
  const t = ac.currentTime, len = ac.sampleRate * .45 | 0, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  if (ringGain) { ringGain.cancelScheduledValues(t); ringGain.setValueAtTime(ringGain.value, t); ringGain.linearRampToValueAtTime(.12, t + .015); }
  for (let i = 0; i < len; i++) { const q = i / ac.sampleRate; d[i] = (Math.random() * 2 - 1) * (Math.exp(-q * 38) + (Math.random() < .02 ? 1.5 : .2) * Math.exp(-q * 9)); }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; f.type = "highpass"; f.frequency.value = 2200; g.gain.value = .34; s.connect(f).connect(g).connect(ac.destination); s.start(t);
  for (let k = 0; k < 7 + n * 3; k++) { // splinters, each a pure glassy ring
    const o = ac.createOscillator(), v = ac.createGain(), at = t + (k < 3 ? 0 : Math.random() * .42), hz = 1900 + Math.random() * 4300, long = .3 + Math.random() * .7;
    o.frequency.value = hz; v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(k < 3 ? .1 : .07, at + .003); v.gain.exponentialRampToValueAtTime(.0006, at + long); o.connect(v).connect(ac.destination); o.start(at); o.stop(at + long);
  }
}

/* ---------- skill canisters ---------- */
$("#skills").addEventListener("click", e => {
  const b = e.target.closest(".can"); if (!b) return;
  $$(".can").forEach(c => c.setAttribute("aria-pressed", c === b));
  const links = b.dataset.used.split("|").map(u => { const [n, h] = u.split(">"); return `<a href="${h}"${h[0] === "#" ? "" : ' target="_blank" rel="noopener"'}>${n}</a>`; });
  $(".found").innerHTML = `<b>${b.textContent}</b> powers ${new Intl.ListFormat("en").format(links)}.`;
});

/* ---------- full stories ---------- */
$$("[data-case]").forEach(b => b.onclick = () => { $("#case-" + b.dataset.case).showModal(); root.classList.add("reading"); });
$$("dialog").forEach(d => {
  d.addEventListener("click", e => { if (e.target === d || e.target.closest(".close")) d.close(); });
  d.addEventListener("close", () => root.classList.remove("reading"));
});

/* ---------- where are we in the shaft? ---------- */
const stops = $$("[data-stop]").map(el => ({ el, n: +el.dataset.stop })), rail = $$(".shaft a"), solid = $(".solid");
let marks = [], cover = [0, 0];
function measure() {
  const y = scrollY; marks = stops.map(({ el, n }) => { const b = el.getBoundingClientRect(); return { n, mid: b.top + y + b.height / 2 }; });
  const b = solid.getBoundingClientRect(); cover = [b.top + y, b.bottom + y];
}
function station() {
  const c = scrollY + innerHeight / 2; let i = 0; while (i < marks.length - 2 && c > marks[i + 1].mid) i++;
  const a = marks[i], b = marks[i + 1];
  if (b.n === 7) return c < b.mid - innerHeight ? 6 : 7; // the solid part of the page hides the jump to the core
  const f = Math.min(1, Math.max(0, (c - a.mid) / (b.mid - a.mid))), t = Math.min(1, Math.max(0, (f - .16) / .68));
  return a.n + t * t * (3 - 2 * t);
}
const covered = () => scrollY >= cover[0] && scrollY + innerHeight <= cover[1];
let world = null, play = null, current = -1;
function onScroll() {
  if (play?.on) return; // the game steers the camera
  const s = station(), n = Math.round(s); world?.go(s);
  if (n !== current) { current = n; rail.forEach((a, i) => i === n - 1 ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")); }
  $(".shaft").classList.toggle("show", n > 0 && n < 7 && scrollY < cover[0] - innerHeight * .4);
}
addEventListener("scroll", onScroll, { passive: true });

/* ---------- launching ---------- */
const speed = $(".speed"), dial = $(".speed .fill"), mph = $(".speed b"), fires = $$("[data-launch]");
let early = -1, flying = false;
/* Without 3D the same launch plays with pictures. */
function fireFlat(sec, b, who) {
  if (sec.classList.contains("firing")) return;
  const img = sec.querySelector(".pad img"), label = b.querySelector(".do");
  if (sec.classList.contains("powered")) { sec.classList.remove("powered"); img.src = img.src.replace("-v.webp", ".webp"); label.textContent = "Launch"; return; }
  const next = new Image(); next.src = img.src.replace(".webp", "-v.webp");
  const land = () => { sec.classList.remove("firing"); sec.classList.add("powered"); img.src = next.src; label.textContent = "Call back"; speed.classList.remove("show", "max"); $("#say").textContent = `${who} transformed.`; };
  if (calm) { blast(); return land(); }
  sec.classList.add("firing"); speed.style.setProperty("--c", getComputedStyle(sec).getPropertyValue("--c")); speed.classList.add("show");
  whoosh(0, .95, 200, 2600); const t0 = performance.now();
  const tick = () => { const v = Math.min(100, (performance.now() - t0) / 9); mph.textContent = v | 0; dial.style.strokeDashoffset = 100 - v; speed.classList.toggle("max", v >= 100); if (v < 100) requestAnimationFrame(tick); else { blast(); setTimeout(land, 350); } };
  tick();
}
function fire(i) {
  const b = fires[i], sec = b.closest(".cavern"), who = b.querySelector(".who").textContent;
  if (root.classList.contains("flat")) return fireFlat(sec, b, who);
  if (!world || !flying) { early = i; return; } // still loading: launch as soon as it is ready
  if (world.busy) return;
  if (world.powered(i)) { world.recall(i); sec.classList.remove("powered"); b.querySelector(".do").textContent = "Launch"; tone(700, 260, .25); return; }
  sec.classList.add("firing"); speed.style.setProperty("--c", getComputedStyle(sec).getPropertyValue("--c")); speed.classList.add("show");
  whoosh(.42, .95, 200, 2600); tone(90, 620, .9, "sawtooth", .42, .05);
  world.launch(i, v => { if (v >= 100) blast(); mph.textContent = v | 0; dial.style.strokeDashoffset = 100 - v; speed.classList.toggle("max", v >= 100); }, () => {
    sec.classList.remove("firing"); sec.classList.add("powered"); b.querySelector(".do").textContent = "Call back";
    speed.classList.remove("show"); $("#say").textContent = `${who} transformed.`;
  });
}
fires.forEach((b, i) => b.onclick = () => fire(i));

/* ---------- playing ---------- */
let wanted = null; // a Play button pressed before the slugs were ready
function startPlay(n, from) {
  if (root.classList.contains("flat")) return;
  if (!play) { wanted = [n, from]; return; }
  if (world.busy) return; queued = -1; play.enter(n ?? play.first(), from);
}
$$(".aim").forEach((b, i) => b.onclick = () => startPlay(i, b));
$(".go").onclick = e => { if (!root.classList.contains("flat")) { e.preventDefault(); startPlay(null, e.currentTarget); } };
const gameSounds = {
  blast, launch: () => whoosh(0, .4, 300, 2800), miss: () => tone(220, 90, .3, "triangle", 0, .16),
  shatter,
  /* a cheerful little "hup!": a breath, then a short vowel through two throat resonances */
  hup(who) {
    if (!soundOn || !ac) return; const t = ac.currentTime, hz = ({ Ferrok: 250, Chronix: 350, Voltip: 400, Embrik: 375, Sonara: 470, Mirajinx: 430 }[who] || 380) * (.95 + Math.random() * .1);
    const out = ac.createGain(), o = ac.createOscillator(), v = ac.createGain(); out.gain.value = 1.5; out.connect(ac.destination); o.type = "sawtooth";
    o.frequency.setValueAtTime(hz * .86, t); o.frequency.linearRampToValueAtTime(hz * 1.32, t + .09); o.frequency.linearRampToValueAtTime(hz * 1.12, t + .17);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(1, t + .035); v.gain.setValueAtTime(1, t + .11); v.gain.linearRampToValueAtTime(0, t + .165); o.connect(v);
    for (const [f, q, a] of [[760, 6, .55], [1380, 9, .32], [2900, 9, .1]]) { const b = ac.createBiquadFilter(), g = ac.createGain(); b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; g.gain.value = a; v.connect(b).connect(g).connect(out); }
    o.start(t); o.stop(t + .2); whoosh(0, .07, 1500, 1100); tone(1700, 500, .03, "triangle", .165, .05);
  },
  pat: () => tone(190, 70, .09, "sine", 0, .28), click: () => { tone(1500, 900, .05, "square", 0, .05); tone(700, 1250, .12, "triangle", .06, .14); }, step: () => tone(120, 55, .08, "sine", 0, .2),
  win: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, f, .5, "triangle", k * .11, .13)),
};

/* Picking a creature in the line-up travels to its cavern, then launches it. */
let queued = -1;
$$("[data-fire]").forEach((a, i) => {
  a.addEventListener("pointerenter", () => world?.poke(i)); a.addEventListener("focus", () => world?.poke(i));
  a.addEventListener("click", () => {
    if (root.classList.contains("flat")) { if (!fires[i].closest(".cavern").classList.contains("powered")) setTimeout(() => fire(i), calm ? 0 : 700); }
    else if (!world?.powered(i)) queued = i;
  });
});
for (const ev of ["wheel", "touchmove"]) addEventListener(ev, () => queued = -1, { passive: true });

/* ---------- start the 3D world once the page itself is on screen ---------- */
async function start() {
  try {
    const [{ createWorld }, { unpack }] = await Promise.all([import("./world.js"), import("./creatures.js")]); await unpack("calm");
    const canvas = $("#world"), w = await createWorld(canvas, { reduced: calm }), tags = $$(".lineup li");
    w.setSides($$(".cavern").map(c => c.classList.contains("flip") ? -1 : 1));
    measure(); w.go(station()); await w.warm(); w.frame(.016);
    world = w; onScroll(); root.classList.add("live");
    const place = () => w.spots().forEach((p, i) => { const t = tags[i].style; t.left = p.x + "px"; t.top = p.y - p.h + "px"; t.height = p.h + "px"; });
    let last = performance.now(), tagged = false, still = 0;
    const loop = now => {
      requestAnimationFrame(loop);
      const dt = now - last; last = now;
      if (document.hidden || !play?.on && covered() || root.classList.contains("reading")) return;
      play?.tick(Math.min(.05, dt / 1000));
      if (calm && !play?.on && w.settled && ++still > 60) return; if (!w.settled) still = 0;
      w.frame(dt / 1000); if (dt < 200) w.pace(dt);
      if (w.at < .02 && scrollY < 4 || !tagged) { place(); tagged = true; }
      if (queued >= 0 && Math.abs(w.at - queued - 1) < .04) { const q = queued; queued = -1; fire(q); }
    };
    requestAnimationFrame(loop);
    new ResizeObserver(() => { w.resize(); measure(); onScroll(); still = 0; tagged = false; }).observe(canvas);
    if (matchMedia("(pointer: fine)").matches && !calm) addEventListener("pointermove", e => w.aim(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), { passive: true });
    // get the flying forms ready while nothing else is going on, so launches start instantly
    const idle = () => new Promise(r => (window.requestIdleCallback || (f => setTimeout(f, 60)))(r, { timeout: 400 }));
    unpack("fast").then(async () => {
      for (let g = 0; g < 6; g++) { if (early < 0) await idle(); w.grow(g); }
      flying = true; if (early >= 0) { const e = early; early = -1; fire(e); }
      const { loadShifo } = await import("./shifo.js"); w.makeGame(await loadShifo()); await idle();
      play = createPlay({
        world: w, sound: gameSounds, onLeave: () => { still = 0; measure(); onScroll(); },
        calmDown(n) { const sec = $$(".cavern")[n]; if (w.powered(n)) w.recall(n); sec.classList.remove("powered"); fires[n].querySelector(".do").textContent = "Launch"; },
      });
      root.classList.add("playable"); if (wanted) startPlay(...wanted);
      if (!w.busy) w.warm();
    }).catch(e => console.warn("The flying forms could not load:", e));
    window.__world = w;
  } catch (err) { console.warn("3D is not available here, showing pictures instead.", err); root.classList.add("flat"); if (early >= 0) fire(early); }
}
new ResizeObserver(() => { measure(); onScroll(); }).observe(document.body);
measure(); onScroll();
requestAnimationFrame(() => setTimeout(start, 0));
