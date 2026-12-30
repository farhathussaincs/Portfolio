// Turns the original project screenshots in images-src/projects into the small WebP files the
// project cards load from public/projects. Run with `npm run images` after adding or changing one.
//
// To add a project picture: put the original (png/jpg/jpeg/webp) in images-src/projects, use
// img: 'projects/<same name>.webp' for the project in src/main.js, then run `npm run images`.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { cutout } from "./cutout.mjs";

const root = path.resolve(import.meta.dirname, "..");
const srcDir = path.join(root, "images-src/projects");
const outDir = path.join(root, "public/projects");

// Every picture fills the card's width (up to 340px) at 8:5: 720x450 stays sharp on 2x screens.
const WIDTH = 720, HEIGHT = 450;
const QUALITY = 82;

// The part of each screenshot worth showing (8:5), in pixels of the original. Without an entry: the middle.
const crops = {
  "ai-chatbot-chat": [560, 80, 1161, 726],
  "url-shortener-home": [251, 0, 1418, 886],
  springboot: [200, 60, 1280, 800],
  pixstock: [214, 0, 1130, 706],
  WaterManagementSystem: [0, 0, 1000, 625],
  LibraryManagementSystem: [112, 0, 520, 325],
  Hospitalsystem: [0, 30, 1312, 820],
  "Plotbuy&sale": [0, 30, 1145, 716],
  Systemproject: [0, 72, 1279, 799],
};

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
  const img = sharp(from), c = crops[name];
  if (c) img.extract({ left: c[0], top: c[1], width: c[2], height: c[3] });
  await img.resize({ width: WIDTH, height: HEIGHT, fit: "cover" }).webp({ quality: name === "pixstock" ? 62 : QUALITY, effort: 6 }).toFile(to); // pixstock: a detailed photo, 3x the size of the rest
  const kb = (f) => Math.round(fs.statSync(f).size / 1024);
  console.log(`${src.padEnd(32)} ${String(kb(from)).padStart(5)} KB -> ${name}.webp ${kb(to)} KB`);
}

// Hero portrait: backdrop removed, square framing with the head near the top
// The polygon is the white collar on the left of the photo; it is almost the colour of the wall.
const collar = [[300, 675], [306, 670], [313, 665], [330, 690], [440, 805], [320, 910], [285, 880], [292, 740]];
await (await cutout(path.join(root, "images-src/profile.jpeg"), collar))
  .extract({ left: 0, top: 29, width: 912, height: 912 })
  .resize(720)
  // neutral studio light: takes out the photo's slight yellow cast and adds a little contrast
  .linear([1.09, 1.095, 1.13, 1], [-9, -9, -9, 0])
  .sharpen({ sigma: 0.6 })
  .webp({ quality: 88, alphaQuality: 95, effort: 6 })
  .toFile(path.join(root, "public/img/profile.webp"));

// Experience icon: "A net" from the Anet logo. The white boxes cover the words CYBER SOLUTION, unreadable at icon size.
const white = (left, top, width, height) => ({ input: { create: { width, height, channels: 3, background: "#fff" } }, left, top });
await sharp(await sharp(path.join(root, "images-src/logo/anet.jpeg"))
  .composite([white(612, 585, 400, 180), white(535, 680, 477, 85)])
  .png().toBuffer())
  .extract({ left: 82, top: 43, width: 894, height: 894 })
  .resize(256)
  .sharpen({ sigma: 0.5 })
  .webp({ quality: 92, effort: 6 })
  .toFile(path.join(root, "public/img/a-net-logo.webp"));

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
