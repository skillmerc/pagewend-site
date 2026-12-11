
export function screenSize(w, h, long = 1600) {
  const W = Number(w), H = Number(h);
  if (!(W > 0 && H > 0)) throw new Error("page size must be above 0");
  const scale = long / Math.max(W, H);
  return { scale, width: Math.max(1, Math.round(W * scale)), height: Math.max(1, Math.round(H * scale)) };
}

export const isLandscape = (p) => p.width > p.height;

export function views(pages, mode = "spread") {
  const n = pages.length, out = [];
  if (!n) return out;
  if (mode === "single") { for (let i = 0; i < n; i++) out.push([i]); return out; }
  out.push([0]);
  let i = 1;
  while (i < n) {
    if (isLandscape(pages[i]) || i + 1 >= n || isLandscape(pages[i + 1])) { out.push([i]); i += 1; }
    else { out.push([i, i + 1]); i += 2; }
  }
  return out;
}

export function viewOf(list, index) {
  const v = list.findIndex((pv) => pv.includes(index));
  return v < 0 ? 0 : v;
}

export function viewLabel(view, total) {
  return view.length === 2 ? `Pages ${view[0] + 1} and ${view[1] + 1} of ${total}` : `Page ${view[0] + 1} of ${total}`;
}

export const readyLine = (n) => `${n} ${n === 1 ? "page" : "pages"}, ready to turn. Nothing left your computer.`;

export function fileProblem(bytes) {
  const n = bytes?.byteLength ?? bytes?.length ?? 0;
  return n === 0 ? "tool.empty" : looksLikePdf(bytes) ? null : "tool.notPdf";
}
export function openProblem(e) {
  const m = String(e?.name) + " " + String(e?.message);
  if (/password/i.test(m)) return "tool.locked";
  if (/dynamically imported|failed to fetch|networkerror|fake worker|importing a module|module script|load failed/i.test(m)) return "tool.noReader";
  return "tool.cannotOpen";
}
export function drawProblem(e, count) {
  const m = String(e?.name) + " " + String(e?.message);
  return e instanceof RangeError || /memory|alloc/i.test(m) ? "tool.memory" : Number(count) > 100 ? "tool.memoryMaybe" : "tool.pageFailed";
}

export function looksLikePdf(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d;
}

export function bookJson(title, pages, opts = {}) {
  return {
    format: "pagewend-book", version: 2, title: String(title || "Book"), rtl: opts.rtl === true,
    pages: pages.map((p, i) => ({ file: `pages/${String(i + 1).padStart(4, "0")}.webp`, width: p.width, height: p.height, links: Array.isArray(p.links) ? p.links : [], text: typeof p.text === "string" ? p.text : "" })),
    dropped: Array.isArray(opts.dropped) ? opts.dropped.map((d) => ({ page: d.page, url: String(d.url || ""), reason: String(d.reason || "") })) : [],
    ...(opts.look ? { look: { ...opts.look } } : {}), // task 3106: background, ink, accent, accent ink, picture and logo addresses
  };
}
