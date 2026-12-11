import APP from "./config.js";

export const FREE_LIMIT = 24; // Free makes books up to 24 pages (app.config.js freeIncludes); Pro has no page limit

let licence = null;
export function useLicence(l) { licence = l; }
export function isPro() {
  try { return !!licence?.status().pro; } catch { return false; }
}

export function overLimit(pro, count, max = FREE_LIMIT) {
  return !pro && Number(count) > max ? { max, count: Number(count) } : null;
}

export function allowed(pro, feature, proFeatures = PRO_FEATURES) {
  return pro || !proFeatures.includes(feature);
}
export const PRO_FEATURES = Object.freeze(["single-file", "wordpress", "bookshelf", "saved-looks"]); // Pro-only exports and tools, named once (later slices)

export const saleOpen = (app = APP) => app.sale !== false && !!app.freemius?.productId;

export const getProUrl = (app = APP) => new URL("#get-pro", app.landingUrl).href;

export function paintStrip(strip, pro) { strip?.classList.toggle("as-strip--pro", !!pro); }
