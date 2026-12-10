import { screenSize } from "./book.js";
import { safeHref, dropReason, shortUrl, boxOf, pageText } from "./links.js";

let lib = null;
async function pdfjs() {
  if (lib) return lib;
  lib = await import("./vendor/pdfjs/pdf.min.mjs");
  lib.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  return lib;
}

let encoder = null, nextId = 1;
const waiting = new Map();
function encodeWorker() {
  if (encoder) return encoder;
  encoder = new Worker(new URL("./encode-worker.js", import.meta.url), { type: "module" });
  encoder.onmessage = (e) => { const w = waiting.get(e.data.id); if (!w) return; waiting.delete(e.data.id); e.data.error ? w.reject(new Error(e.data.error)) : w.resolve(e.data.blob); };
  return encoder;
}
function toWebp(bitmap) {
  const id = nextId++;
  return new Promise((resolve, reject) => { waiting.set(id, { resolve, reject }); encodeWorker().postMessage({ id, bitmap }, [bitmap]); });
}

export async function openPdf(bytes) {
  const { getDocument } = await pdfjs();
  const task = getDocument({ data: bytes, isEvalSupported: false, useWasm: false, wasmUrl: new URL("./vendor/pdfjs/wasm/openjpeg_nowasm_fallback.js", import.meta.url).href.replace(/[^/]+$/, ""), enableXfa: false, stopAtErrors: false });
  const doc = await task.promise;
  return { doc, count: doc.numPages, close: () => task.destroy() };
}

export async function renderPage(doc, n, long = 1600) {
  const page = await doc.getPage(n);
  const base = page.getViewport({ scale: 1 });
  const size = screenSize(base.width, base.height, long);
  const viewport = page.getViewport({ scale: size.scale });
  const canvas = document.createElement("canvas");
  canvas.width = size.width; canvas.height = size.height;
  await page.render({ canvas, viewport, background: "#ffffff" }).promise;
  const bitmap = await createImageBitmap(canvas);
  canvas.width = canvas.height = 0; // free the pixels at once: a 200-page book must not hold 200 canvases
  page.cleanup();
  const blob = await toWebp(bitmap);
  return { blob, width: size.width, height: size.height, sourceWidth: base.width, sourceHeight: base.height };
}

export async function pageExtras(doc, page, n) {
  const vp = page.getViewport({ scale: 1 });
  const links = [], dropped = [];
  let annots = [];
  try { annots = await page.getAnnotations({ intent: "display" }); } catch { annots = []; }
  for (const a of annots) {
    if (a?.subtype !== "Link") continue;
    const box = boxOf(toView(vp.transform, a.rect), vp.width, vp.height);
    if (!box) continue;
    const raw = a.unsafeUrl ?? a.url;
    if (raw != null) {
      const href = safeHref(String(raw));
      if (href) links.push({ ...box, href }); else dropped.push({ page: n, url: shortUrl(raw), reason: dropReason(raw) });
      continue;
    }
    if (a.dest != null) { const to = await destPage(doc, a.dest); if (to) links.push({ ...box, page: to }); continue; }
    const named = { FirstPage: 1, LastPage: doc.numPages, NextPage: Math.min(doc.numPages, n + 1), PrevPage: Math.max(1, n - 1) }[a.action];
    if (named) { links.push({ ...box, page: named }); continue; }
    if (a.actions || a.action === "JavaScript") dropped.push({ page: n, url: "", reason: "a script action: it could run code in a reader's browser" });
  }
  let text = "";
  try { text = pageText((await page.getTextContent()).items); } catch { text = ""; }
  return { links, dropped, text };
}

function toView(m, r) {
  if (!Array.isArray(r) || r.length < 4) return null;
  const p = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const a = p(r[0], r[1]), b = p(r[2], r[3]);
  return [a[0], a[1], b[0], b[1]];
}

async function destPage(doc, dest) {
  try {
    const d = typeof dest === "string" ? await doc.getDestination(dest) : dest;
    const ref = Array.isArray(d) ? d[0] : null;
    if (ref == null) return 0;
    const index = typeof ref === "number" ? ref : await doc.getPageIndex(ref);
    return index >= 0 && index < doc.numPages ? index + 1 : 0;
  } catch { return 0; }
}
