/* Shifo: the slinger who carries, launches and catches the slugs. His model, skeleton and
   texture come from assets/shifo.glb and his blaster from assets/blaster.glb (see
   shifo-design.js for the shapes). The game moves his joints directly. */
import { BackSide, Color, Group, ShaderMaterial, SkinnedMesh, Vector3, Mesh } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const { max, min, sin, cos, abs, PI } = Math;

/* a thin dark outline, like the slugs have, that follows the skeleton */
const ink = new ShaderMaterial({ side: BackSide, vertexShader: `#include <common>
  #include <skinning_pars_vertex>
  void main(){ vec3 transformed = position, objectNormal = normal;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vec4 p = modelViewMatrix * vec4(transformed, 1.); vec3 n = normalize(normalMatrix * objectNormal); p.xyz += n * .0015 * -p.z; gl_Position = projectionMatrix * p; }`, fragmentShader: "void main(){ gl_FragColor = vec4(.018, .02, .05, 1.); }" });
/* cave light catching his edges */
function lit(m) {
  m.emissive.setScalar(.24);
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float fr = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 2.6); outgoingLight += vec3(.62, .9, 1.) * fr * .32;\n#include <opaque_fragment>"); };
}
const bytes = async id => Uint8Array.from(atob(document.getElementById(id).textContent.trim()), c => c.charCodeAt(0)).buffer;

/* loads both files, which travel inside the page so it works however it is opened */
export async function loadShifo() {
  const L = new GLTFLoader(), [him, gun] = await Promise.all(["glb-shifo", "glb-blaster"].map(async id => L.parseAsync(await bytes(id), "")));
  const model = him.scene, B = {}; model.traverse(o => { if (o.isBone) B[o.name] = o; });
  const body = model.getObjectByName("Body"), face = model.getObjectByName("Face"), blaster = gun.scene.getObjectByName("Blaster");
  lit(body.material); lit(blaster.material); if (face.material !== body.material) lit(face.material);
  const line = new SkinnedMesh(body.geometry, ink); line.bind(body.skeleton, body.bindMatrix); body.parent.add(line); blaster.add(new Mesh(blaster.geometry, ink));
  for (const o of [body, face, line]) o.frustumCulled = false; // his box is measured with arms out
  model.getObjectByName("BlasterSocket").add(gun.scene);
  const J = { cradle: gun.scene.getObjectByName("Cradle"), muzzle: gun.scene.getObjectByName("Muzzle") }, mark = (name, bone, x, y, z) => { const g = J[name] = new Group(); g.position.set(x, y, z); B[bone].add(g); };
  mark("palm", "LeftHand", -.06, -.2, 0); mark("shoulder", "Chest", .47, .6, 0); mark("crown", "Head", 0, .5, 0);
  return { root: model, B, J, face };
}

/* Joint angles for each thing he does. [x, y, z] turns, in radians; zero means arms straight down. */
const POSES = {
  stand: { body: [0, 0, 0], head: [0, 0, 0], armR: [.05, 0, -.2], elbowR: [-.45, 0, 0], armL: [.05, 0, .2], elbowL: [-.3, 0, 0] },
  wave: { body: [0, -.08, -.05], head: [-.06, .1, .12], armR: [.05, 0, -.24], elbowR: [-.5, 0, 0], armL: [-.15, 0, 1.7], elbowL: [0, 0, 1.2] },
  offer: { body: [.08, .1, 0], head: [.2, .25, 0], armR: [.1, 0, -.24], elbowR: [-.5, 0, 0], armL: [-.72, 0, .42], elbowL: [-.8, 1.5, 0] },
  lift: { body: [0, -.05, 0], head: [-.02, .5, .1], armR: [.1, 0, -.24], elbowR: [-.5, 0, 0], armL: [-1.1, 0, .5], elbowL: [-1.3, 1.4, 0] },
  aim: { body: [0, -.32, 0], head: [0, .3, 0], armR: [-1.42, 0, .08], elbowR: [-.12, 0, 0], armL: [-1.12, -.1, -.5], elbowL: [-.62, 0, 0] },
  kick: { body: [-.14, -.4, 0], head: [-.05, .34, 0], armR: [-1.85, 0, .05], elbowR: [-.35, 0, 0], armL: [-1.3, -.1, -.35], elbowL: [-.75, 0, 0] },
  load: { body: [.04, -.2, 0], head: [.28, -.35, 0], armR: [-.95, 0, .1], elbowR: [-.62, 0, 0], armL: [-.5, 0, .25], elbowL: [-.7, 0, 0] },
  cheer: { body: [-.08, 0, 0], head: [-.2, 0, 0], armR: [-2.7, 0, -.35], elbowR: [-.25, 0, 0], armL: [.1, 0, .35], elbowL: [-1.3, 0, .2] },
};
const NAMES = ["body", "head", "armR", "elbowR", "armL", "elbowL"];

export class Shifo {
  constructor(built) { Object.assign(this, built); this.hip = this.B.Hips.position.y; this.now = Object.fromEntries(NAMES.map(n => [n, [...POSES.stand[n]]])); this.pose = "stand"; this.walk = 0; this.stride = 0; this.pitch = 0; this.talk = 0; this.t = 0; this.look = [0, 0]; }
  set(pose) { this.pose = pose; }
  /* where a named point on him is, in world space */
  at(name, out = new Vector3()) { return this.J[name].getWorldPosition(out); }
  update(dt, snap = false) {
    const { B, now } = this, P = POSES[this.pose], t = this.t += dt, k = snap ? 1 : 1 - Math.exp(-dt * (this.pose === "kick" ? 26 : 9));
    for (const n of NAMES) for (let a = 0; a < 3; a++) now[n][a] += (P[n][a] - now[n][a]) * k;
    const w = this.walk; this.stride += dt * w * 7.6; const s = sin(this.stride), c = cos(this.stride), aim = this.pose === "aim" || this.pose === "kick" ? this.pitch : 0, [bx, by, bz] = now.body, [hx, hy, hz] = now.head, breath = sin(t * 2.2) * .018;
    B.Hips.rotation.set(.03 * w, -.1 * s * w, .03 * c * w); B.Hips.position.y = this.hip + (abs(c) * .07 - .06) * w - .012 * (1 - w);
    B.Spine.rotation.set((bx + breath) * .4, by * .4 + .08 * s * w, bz * .4); B.Chest.rotation.set((bx + breath) * .6, by * .6 + .12 * s * w, bz * .6);
    B.Neck.rotation.set((hx - aim * .6) * .35, hy * .35, hz * .35); B.Head.rotation.set((hx - aim * .6) * .65, (hy + this.look[0] * .25) * .65, hz * .65);
    const arm = (side, a, e, swing) => { B[side + "UpperArm"].rotation.set(a[0] + swing - aim, a[1], a[2]); B[side + "LowerArm"].rotation.set(e[0] - abs(swing) * .3, e[1], e[2]); };
    arm("Right", now.armR, now.elbowR, -s * .3 * w); arm("Left", now.armL, now.elbowL, s * .55 * w); if (this.pose === "wave") B.LeftLowerArm.rotation.z += sin(t * 11) * .38; this.palm = (this.palm || 0) + ((this.pose === "wave" ? 1.45 : 0) - (this.palm || 0)) * k; B.LeftHand.rotation.y = this.palm; // palm to the front
    for (const [side, d] of [["Right", 1], ["Left", -1]]) { B[side + "UpperLeg"].rotation.set((d * s * .58 - .05) * w - .02 * (1 - w), 0, -d * .07 * (1 - w)); B[side + "LowerLeg"].rotation.x = .04 + (.08 + max(0, d * c) * .95) * w; B[side + "Foot"].rotation.x = -d * s * .2 * w; }
    const b = (t + 2) % 3.9, m = this.face.morphTargetInfluences; m[0] = b < .16 ? sin(b / .16 * PI) : 0; m[1] += ((this.talk > 0 ? .55 + sin(t * 17) * .45 : 0) - m[1]) * min(1, dt * 18); this.talk -= dt;
  }
}
