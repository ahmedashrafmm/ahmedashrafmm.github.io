/* The game screen: aiming, revealed facts, and moving between caverns.
   Every fact comes from the project's own story window, so nothing is only in the game. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const POWER = {
  Ferrok: "Ferrok smashes everything on its path. Try lining two up.",
  Chronix: "Chronix freezes every crystal for a few seconds.",
  Voltip: "Voltip's lightning jumps to the next crystal nearby.",
  Embrik: "Embrik's blast breaks everything close to the hit.",
  Sonara: "Sonara follows the sound, so close is good enough.",
  Mirajinx: "Mirajinx splits into three.",
};
const touch = matchMedia("(pointer: coarse)").matches;

export function createPlay({ world, sound, calmDown, onLeave }) {
  const root = document.documentElement, box = $("#play"), field = $(".field"), cross = $(".cross"), tray = $(".tray"), fact = $(".fact"), pips = $$(".pips i"), card = $(".won"), next = $("#next"), story = $("#story-btn"), bubble = $(".bubble");
  const caverns = $$(".cavern").map(sec => { const id = sec.id; return { sec, id, name: sec.querySelector("h2").textContent, who: sec.querySelector(".who").textContent, colour: getComputedStyle(sec).getPropertyValue("--c"), facts: $$(`#case-${id} .built li`).map(l => l.textContent) }; });
  const best = caverns.map(() => 0), broken = caverns.map(() => new Set());
  let steps = 0, met = false, now = -1, shots = 0, open = [], aim = { x: 0, y: 0 }, back = null;

  const draw = () => { const w = innerWidth, h = innerHeight; aim.x = Math.min(w - 12, Math.max(12, aim.x)); aim.y = Math.min(h - 12, Math.max(12, aim.y)); cross.style.transform = `translate(${aim.x}px,${aim.y}px)`; world.game.aimAt(aim.x / w * 2 - 1, 1 - aim.y / h * 2); };
  const say = (...lines) => { fact.replaceChildren(...lines.map(t => Object.assign(document.createElement("span"), { textContent: t }))); };

  function enter(n, from) {
    if (now < 0) { back = from || document.activeElement; box.hidden = false; root.classList.add("playing"); for (const el of [$("main"), $(".shaft"), $(".bar nav")]) el.inert = true; }
    calmDown(n); now = n; shots = 0; open = []; const c = caverns[n];
    box.style.setProperty("--c", c.colour); $("#play-title").textContent = c.name; $(".power").textContent = POWER[c.who];
    pips.forEach(p => p.classList.remove("on")); card.hidden = true; tray.hidden = false; field.hidden = false; cross.classList.add("off"); box.classList.add("meeting");
    const hint = touch ? `Tap a crystal to launch ${c.who}.` : `Aim at a crystal, then click to launch ${c.who}.`;
    say(`${c.who} is climbing aboard. ${touch ? "Tap" : "Click"} to skip.`); let told = false, walked = 0; clearInterval(steps); steps = setInterval(() => { const g = world.game.phase; if (g === "walk" || g === "done" && ++walked > 5) sound.step(); if (g !== "walk" && g !== "done" || walked > 12) { if (g !== "done") walked = 0; } }, 380);
    aim = { x: innerWidth / 2, y: innerHeight * .4 }; world.go(n + 1);
    world.game.enter(n, {
      shoot() { shots++; sound.launch(); cross.classList.add("off"); }, flash: sound.blast, first: !met, who: c.who, hup: () => sound.hup(c.who), pat: sound.pat, click: sound.click,
      ready() { cross.classList.remove("off"); box.classList.remove("meeting"); if (!told) { told = true; say(hint); } draw(); },
      speak(text) { bubble.textContent = text; bubble.hidden = !text; },
      hit(list, won) {
        if (!list.length) { sound.miss(); say("Missed. Try again."); return; }
        sound.shatter(list.length); const fresh = list.map(() => { const f = c.facts[open.length]; broken[n].add(open.length); pips[open.length].classList.add("on"); open.push(f); return f; }); say(...fresh);
        if (won) best[n] = best[n] ? Math.min(best[n], shots) : shots;
      },
      home: finish,
    }); met = true;
    draw(); field.focus({ preventScroll: true });
  }
  const left = () => { for (let k = 1; k <= 6; k++) { const n = (now + k) % 6; if (!best[n]) return n; } return -1; };
  function finish() {
    const c = caverns[now], n = left(); tray.hidden = true; field.hidden = true; cross.classList.add("off"); sound.win();
    $("#won-title").textContent = `Cleared in ${shots} ${shots === 1 ? "shot" : "shots"}`;
    $(".won ul").replaceChildren(...c.facts.map(f => Object.assign(document.createElement("li"), { textContent: f })));
    next.textContent = n < 0 ? "Reach the core" : "Next cavern"; card.hidden = false; next.focus({ preventScroll: true });
    const h = innerHeight, top = h - card.getBoundingClientRect().top; world.game.rest(top, $(".goal").getBoundingClientRect().bottom);
  }
  function leave(to) {
    if (now < 0) return; const c = caverns[now], count = broken.reduce((s, b) => s + b.size, 0); world.game.leave(); clearInterval(steps); now = -1; box.hidden = true; root.classList.remove("playing");
    for (const el of [$("main"), $(".shaft"), $(".bar nav")]) el.inert = false;
    if (count) { const p = $(".tally"); p.hidden = false; p.textContent = count === 18 ? "You broke all 18 crystals." : `You broke ${count} of 18 crystals.`; }
    root.style.scrollBehavior = "auto"; to ? to.scrollIntoView({ block: "end" }) : c.sec.scrollIntoView(); root.style.scrollBehavior = ""; onLeave();
    (to ? to.querySelector("a") : c.sec.querySelector(".aim"))?.focus({ preventScroll: true });
  }

  const at = e => { aim.x = e.clientX; aim.y = e.clientY; draw(); };
  field.addEventListener("pointermove", at); field.addEventListener("pointerdown", e => { field.setPointerCapture(e.pointerId); at(e); });
  field.addEventListener("pointerup", e => { at(e); world.game.shoot(); });
  const held = new Set(), ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  addEventListener("keydown", e => {
    if (now < 0 || document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") { e.preventDefault(); return leave(); }
    if (field.hidden) return;
    if (ARROW[e.key]) { e.preventDefault(); held.add(e.key); }
    else if ((e.key === " " || e.key === "Enter") && document.activeElement === field) { e.preventDefault(); if (!e.repeat) world.game.shoot(); }
  });
  addEventListener("keyup", e => held.delete(e.key)); addEventListener("blur", () => held.clear());
  addEventListener("resize", () => now >= 0 && draw());
  $("#quit").onclick = () => leave();
  next.onclick = () => { const n = left(); n < 0 ? leave($("#contact")) : enter(n); };
  story.onclick = () => $(`#case-${caverns[now].id}`).showModal();

  const follow = () => { if (now < 0 || bubble.hidden) return; const [x, y] = world.game.crown(), w = bubble.offsetWidth; bubble.style.transform = `translate(${Math.min(innerWidth - w - 10, Math.max(10, x))}px,${Math.max(box.classList.contains("meeting") ? 62 : $(".goal").getBoundingClientRect().bottom + 8, y)}px)`; };

  return {
    enter, leave, get on() { return now >= 0; }, first: () => { const n = best.findIndex(b => !b); return n < 0 ? 0 : n; },
    /* smooth keyboard aiming */
    tick(dt) { follow(); if (now < 0 || !held.size) return; for (const k of held) { aim.x += ARROW[k][0] * dt * 620; aim.y += ARROW[k][1] * dt * 620; } draw(); },
  };
}
