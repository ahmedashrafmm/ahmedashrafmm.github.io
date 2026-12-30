/* The six slugs as living things. Their shapes are designed in slugs.js, voltip.js and
   embrik.js; the page carries finished, slimmed-down copies that are unpacked here. */
import { BufferAttribute, BufferGeometry, Group } from "three";
import { embrikCalm, embrikFast } from "./embrik.js";
import { tape } from "./melt.js";
import { calmSlug, chronix, fastSlug, ferrok, mirajinx, sonara } from "./slugs.js";
import { voltipCalm, voltipFast } from "./voltip.js";

const both = o => ({ calm: () => calmSlug(o), fast: () => fastSlug(o) });
export const BUILD = {
  ferrok: both(ferrok), chronix: both(chronix), voltip: { calm: voltipCalm, fast: voltipFast },
  embrik: { calm: embrikCalm, fast: embrikFast }, sonara: both(sonara), mirajinx: both(mirajinx),
};
export const GLOW = { ferrok: "#7dffe0", chronix: "#d6f8ff", voltip: "#ffe45c", embrik: "#ffc23d", sonara: "#e3a8ff", mirajinx: "#7dffd0" };

/* ---------- unpacking stored shapes ---------- */
const store = {}, clamp = v => Math.min(1, Math.max(0, v));
export const stored = form => !!store[form];

/* Data sits at the end of the page, so it may still be arriving when this is called. */
async function text(id) {
  for (;;) { const el = document.getElementById(id); if (el && (el.nextElementSibling || document.readyState !== "loading")) return el.textContent; if (!el && document.readyState === "complete") throw new Error("missing " + id); await new Promise(r => setTimeout(r, 40)); }
}
export async function unpack(form) {
  if (store[form]) return;
  const raw = Uint8Array.from(atob((await text("slugs-" + form)).trim()), c => c.charCodeAt(0));
  const buf = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  store[form] = { head, data: new Uint8Array(buf, 4 + n), made: {} };
}
/* Every number is stored as its change from the previous one, split into low and high bytes. */
function shape({ v, i: ni, at, lo, size }, data) {
  let o = at; const g = new BufferGeometry(), P = new Float32Array(v * 3);
  for (let a = 0; a < 3; a++) { let q = 0; for (let k = 0; k < v; k++) { const z = data[o + k] | data[o + v + k] << 8; q += z >> 1 ^ -(z & 1); P[k * 3 + a] = lo[a] + q / 4095 * size; } o += v * 2; }
  g.setAttribute("position", new BufferAttribute(P, 3)); if (!ni) return g;
  const plane = f => { let q = 0; for (let k = 0; k < v; k++) { q = q + data[o + k] & 255; f(k, q); } o += v; };
  const N = new Float32Array(v * 3), C = new Float32Array(v * 3), G = new Float32Array(v), I = new Uint16Array(ni);
  plane((k, q) => N[k * 3] = q / 127 - 1); plane((k, q) => N[k * 3 + 1] = q / 127 - 1);
  for (let k = 0; k < v; k++) { let x = N[k * 3], y = N[k * 3 + 1]; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1); } const l = Math.hypot(x, y, z); N[k * 3] = x / l; N[k * 3 + 1] = y / l; N[k * 3 + 2] = z / l; }
  for (let a = 0; a < 3; a++) plane((k, q) => C[k * 3 + a] = (q / 127) ** 2);
  plane((k, q) => G[k] = q / 63);
  let top = 0; for (let k = 0; k < ni; k++) { const d = data[o + k] | data[o + ni + k] << 8; I[k] = top - d; if (!d) top++; }
  for (const [k, a, n] of [["normal", N, 3], ["color", C, 3], ["glow", G, 1]]) g.setAttribute(k, new BufferAttribute(a, n));
  g.setIndex(new BufferAttribute(I, 1)); return g;
}
function build(kind, form) {
  const s = store[form], live = tape.next; let i = 0;
  tape.next = () => { const id = kind + i, h = s.head[kind][i++]; return s.made[id] ??= shape(h, s.data); };
  try { return BUILD[kind][form](); } finally { tape.next = live; }
}

/* ---------- a living slug: holds both forms and animates whichever is showing ---------- */
export class Creature {
  constructor(kind) {
    this.kind = kind; this.root = new Group(); this.p = build(kind, "calm"); this.root.add(this.p.root);
    this.powered = false; this.seed = kind.charCodeAt(0) * .7 + kind.length; this.look = { x: 0, y: 0 }; this.hop = 0; this.squash = 0;
  }
  grow() { if (!this.v && store.fast) { this.v = build(this.kind, "fast"); this.v.root.visible = false; this.root.add(this.v.root); } return this; }
  power(on) { if (on) this.grow(); if (on && !this.v) return; this.powered = on; this.p.root.visible = !on; if (this.v) this.v.root.visible = on; }
  flash(k) { for (const f of [this.p, this.v]) if (f) { f.mat.userData.u.uFlash.value = k; f.face.flash.value = k; } }
  update(t, dt) {
    const f = this.powered ? this.v : this.p, s = this.seed, b = (t + s * 1.7) % 4.3, { x, y } = this.look;
    f.face.shut.value = b < .16 ? Math.sin(b / .16 * Math.PI) : 0; f.face.look.value.set(x, y); f.tick?.(t + s);
    if (!this.powered) {
      const w = Math.sin(t * 2.1 + s), q = this.squash;
      this.hop = Math.max(0, this.hop - dt * 1.7);
      const j = Math.sin(clamp(this.hop) * Math.PI);
      f.root.position.y = j * .7; f.root.scale.set(1 - w * .012 + q * .22 - j * .06, 1 + w * .022 - q * .34 + j * .1, 1 - w * .012 + q * .22 - j * .06);
      f.root.rotation.set(-y * .1, x * .3, Math.sin(t * 1.3 + s) * .035);
    } else {
      f.root.position.y = Math.sin(t * 1.9 + s) * .13;
      f.root.rotation.set(-.06 - y * .12, x * .22, Math.sin(t * 1.2 + s) * .1 - x * .16);
      f.arms.forEach((g, i) => g.rotation.set(Math.sin(t * 2.4 + i * 2.2) * .16, 0, (i ? 1 : -1) * Math.sin(t * 1.9 + i) * .09));
      f.trail.material.uniforms.t.value = t;
    }
  }
}
