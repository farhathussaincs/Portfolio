// Cuts a person out of a photo taken against a plain, light, evenly lit backdrop. Only the backdrop is
// removed: pixels of the person keep their colour, and hair edges get soft transparency.
import sharp from "sharp";

// `keep` is an optional polygon ([x, y] in photo pixels) that always stays: for white clothing touching the backdrop.
export async function cutout(file, keep = []) {
  const { data: src, info } = await sharp(file).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info, N = W * H;
  const lum = new Float32Array(N);
  for (let i = 0; i < N; i++) lum[i] = src[i * 3] * 0.3 + src[i * 3 + 1] * 0.59 + src[i * 3 + 2] * 0.11;

  // backdrop colour: the median of the top rows
  const mid = (c) => Array.from({ length: W * 10 }, (_, i) => src[i * 3 + c]).sort((a, b) => a - b)[W * 5];
  const bg = [mid(0), mid(1), mid(2)], bgLum = bg[0] * 0.3 + bg[1] * 0.59 + bg[2] * 0.11;
  const diff = (i) => Math.max(...bg.map((b, c) => Math.abs(src[i * 3 + c] - b)));

  const kept = (i) => {
    const x = (i % W) + 0.5, y = ((i / W) | 0) + 0.5;
    let inside = false;
    keep.forEach(([x1, y1], k) => {
      const [x2, y2] = keep[(k + 1) % keep.length];
      if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
    });
    return inside;
  };

  // the backdrop is whatever matches that colour and is connected to the top edge (so a white shirt stays)
  const dist = new Int16Array(N).fill(-1), queue = [];
  for (let x = 0; x < W; x++) if (diff(x) < 12) { dist[x] = 0; queue.push(x); }
  const near = (i, f) => { const x = i % W; if (x) f(i - 1); if (x < W - 1) f(i + 1); if (i >= W) f(i - W); if (i < N - W) f(i + W); };
  for (let q = 0; q < queue.length; q++) near(queue[q], (j) => { if (dist[j] < 0 && diff(j) < 12 && !kept(j)) { dist[j] = 0; queue.push(j); } });

  // edge band: how much of the backdrop shines through, judged against the darkest pixel nearby
  const BAND = 5, R = 5, out = Buffer.alloc(N * 4);
  for (let q = 0; q < queue.length; q++) { const d = dist[queue[q]]; if (d < BAND) near(queue[q], (j) => { if (dist[j] < 0) { dist[j] = d + 1; queue.push(j); } }); }
  for (let i = 0; i < N; i++) {
    let a = dist[i] === 0 ? 0 : 1;
    if (dist[i] > 0 && !kept(i)) {
      const x = i % W, y = (i / W) | 0;
      let dark = 255;
      for (let v = Math.max(0, y - R); v <= Math.min(H - 1, y + R); v++) for (let u = Math.max(0, x - R); u <= Math.min(W - 1, x + R); u++) dark = Math.min(dark, lum[v * W + u]);
      const cover = Math.min(1, Math.max(0, ((bgLum - lum[i]) / Math.max(20, bgLum - dark)) * 1.2 - 0.04));
      const inner = (dist[i] - 1) / BAND; // deeper into the person: trust the pixel more
      a = cover + (1 - cover) * inner * inner;
    }
    for (let c = 0; c < 3; c++) {
      const v = src[i * 3 + c];
      // take the backdrop's light back out of half-transparent pixels, so no pale fringe is left
      out[i * 4 + c] = a > 0.02 && a < 1 ? Math.min(255, Math.max(0, (v - (1 - a) * bg[c]) / a)) : v;
    }
    out[i * 4 + 3] = Math.round(a * 255);
  }
  return sharp(out, { raw: { width: W, height: H, channels: 4 } });
}
