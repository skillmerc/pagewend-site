export const LONG_SIDES = [1600, 1400, 1200, 1000];
export const QUALITIES = [["High", 0.85], ["Medium", 0.72], ["Low", 0.6]];

export function sampleIndexes(sizes, k = 5) {
  const n = sizes.length; if (!n) return [];
  const out = new Set([sizes.indexOf(Math.max(...sizes))]);
  for (let j = 0; out.size < Math.min(k, n) && j < n; j++) out.add(Math.floor((j + 0.5) * n / Math.min(k, n)) % n);
  return [...out];
}

export function estimateAfter(sizes, samples) {
  let b = 0, a = 0;
  for (const s of samples) { b += sizes[s.i]; a += Math.min(s.after, sizes[s.i]); }
  const total = sizes.reduce((x, y) => x + y, 0);
  return Math.round(b ? total * (a / b) : total);
}

export async function shrinkPages(pages, long, quality, encode, onPage = () => {}) {
  const out = [];
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i], s = Math.min(1, long / Math.max(p.width, p.height)), b = await encode(p.blob, long, quality);
    out.push(b.size < p.blob.size ? { blob: b, width: Math.max(1, Math.round(p.width * s)), height: Math.max(1, Math.round(p.height * s)), changed: true } : { blob: p.blob, width: p.width, height: p.height, changed: false });
    onPage(i + 1);
  }
  return out;
}
