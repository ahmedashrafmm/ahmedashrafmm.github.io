// Packs src/, three.js and the stored slugs (baked-calm.txt, baked-fast.txt) into index.html.
// Changing a slug's shape in slugs.js, voltip.js or embrik.js also needs the slugs stored again.
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
const here = f => new URL(f, import.meta.url), page = here("../index.html");
const out = await build({ entryPoints: [here("./main.js").pathname], bundle: true, minify: true, format: "iife", target: "es2022", loader: { ".mp3": "dataurl" }, write: false });
const html = readFileSync(page, "utf8"), mark = "<!-- app: packed from src/, do not edit here -->";
const slugs = ["calm", "fast"].map(f => `<script type="text/plain" id="slugs-${f}">${readFileSync(here(`./baked-${f}.txt`), "utf8")}</script>\n`).join("")
  + ["shifo", "blaster"].map(f => `<script type="text/plain" id="glb-${f}">${readFileSync(here(`../assets/${f}.glb`)).toString("base64")}</script>\n`).join("");
writeFileSync(page, html.slice(0, html.indexOf(mark)) + mark + "\n<script>" + out.outputFiles[0].text + "</script>\n" + slugs + "</body></html>\n");
