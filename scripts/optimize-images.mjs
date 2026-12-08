// Turns the original project screenshots in images-src/projects into the small WebP files the
// project cards load from public/projects. Run with `npm run images` after adding or changing one.
//
// To add a project picture: put the original (png/jpg/jpeg/webp) in images-src/projects, use
// img: 'projects/<same name>.webp' for the project in src/main.js, then run `npm run images`.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const srcDir = path.join(root, "images-src/projects");
const outDir = path.join(root, "public/projects");

// Cards are 300px wide and ~250px tall, cropped from the top left: 520px tall stays sharp on 2x screens.
const HEIGHT = 520;
const QUALITY = 80;

const main = fs.readFileSync(path.join(root, "src/main.js"), "utf8");
const wanted = [...new Set([...main.matchAll(/'projects\/([^']+)\.webp'/g)].map((m) => m[1]))];
const sources = new Map(
  fs.readdirSync(srcDir)
    .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
    .map((f) => [f.replace(/\.[^.]+$/, ""), f])
);

fs.mkdirSync(outDir, { recursive: true });
let missing = 0;
for (const name of wanted) {
  const src = sources.get(name);
  if (!src) {
    console.warn(`missing: src/main.js uses projects/${name}.webp but images-src/projects has no ${name}.png/.jpg`);
    missing++;
    continue;
  }
  const from = path.join(srcDir, src), to = path.join(outDir, `${name}.webp`);
  await sharp(from).resize({ height: HEIGHT, withoutEnlargement: true }).webp({ quality: QUALITY, effort: 6 }).toFile(to);
  const kb = (f) => Math.round(fs.statSync(f).size / 1024);
  console.log(`${src.padEnd(32)} ${String(kb(from)).padStart(5)} KB -> ${name}.webp ${kb(to)} KB`);
}

// WebP files no project uses any more
for (const f of fs.readdirSync(outDir)) {
  if (f.endsWith(".webp") && !wanted.includes(f.slice(0, -5))) {
    fs.rmSync(path.join(outDir, f));
    console.log(`removed unused public/projects/${f}`);
  }
}
const unused = [...sources.keys()].filter((n) => !wanted.includes(n));
if (unused.length) console.log(`not used by any project (kept in images-src): ${unused.join(", ")}`);
if (missing) process.exitCode = 1;
