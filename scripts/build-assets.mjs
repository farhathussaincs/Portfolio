// Builds what the page loads, before `next dev` / `next build`:
//   public/assets/three.<hash>.js  only the parts of Three.js r128 the 3D scene uses (was all of it, from a CDN)
//   public/assets/main.<hash>.js   src/main.js, minified, pointing at the three file above
//   public/assets/fonts.<hash>.css styles/fonts.css: self-hosted fonts, loaded after first paint
//   src/generated/page.css         styles/globals.css, minified, inlined into the HTML by pages/_document.jsx
//   src/generated/assets.json      the hashed file names, for pages/_document.jsx
// Hashed names change with the content, so browsers can cache these files for a year (see netlify.toml).
import { build, transform } from "esbuild";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const hash = (code) => createHash("sha256").update(code).digest("hex").slice(0, 10);
const outDir = path.join(root, "public/assets");
const genDir = path.join(root, "src/generated");
const emit = (name, ext, code) => {
  const file = `/assets/${name}.${hash(code)}.${ext}`;
  fs.writeFileSync(path.join(root, "public", file), code);
  return file;
};

for (const d of [outDir, genDir]) {
  fs.rmSync(d, { recursive: true, force: true });
  fs.mkdirSync(d, { recursive: true });
}

const main = read("src/main.js");

// Every THREE.<Name> the page uses becomes one named export of a small global THREE bundle.
const used = [...new Set(main.match(/\bTHREE\.[A-Za-z0-9_]+/g).map((m) => m.slice(6)))].sort();
const three = await build({
  stdin: { contents: `export { ${used.join(", ")} } from "three";`, resolveDir: root },
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "THREE",
  target: "es2019",
  legalComments: "none",
  write: false,
});
const threeFile = emit("three", "js", three.outputFiles[0].text);

if (!main.includes("'/js/three.min.js'")) throw new Error("src/main.js no longer loads '/js/three.min.js'");
// A classic (non-module) script: esbuild keeps its top-level names and only minifies.
const mainOut = await transform(main.replace("'/js/three.min.js'", JSON.stringify(threeFile)), {
  minify: true,
  target: "es2020",
  legalComments: "none",
});
const mainFile = emit("main", "js", mainOut.code);

const css = (src) => transform(src, { loader: "css", minify: true, legalComments: "inline" }).then((r) => r.code);
const fontsFile = emit("fonts", "css", await css(read("styles/fonts.css")));
const pageCss = await css(read("styles/globals.css"));
fs.writeFileSync(path.join(genDir, "page.css"), pageCss);

const assets = { main: mainFile, three: threeFile, fonts: fontsFile };
fs.writeFileSync(path.join(genDir, "assets.json"), JSON.stringify(assets, null, 2) + "\n");
const kb = (f) => (fs.statSync(path.join(root, "public", f)).size / 1024).toFixed(0) + " KB";
console.log(`assets: ${mainFile} ${kb(mainFile)}, ${threeFile} ${kb(threeFile)}, ${fontsFile}, inline CSS ${(pageCss.length / 1024).toFixed(0)} KB`);
