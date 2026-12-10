export const DEFAULT_LOOK = { background: "#26262b", accent: "#c995f5", backgroundImage: "", logo: "" };
export const LOGO_LONG = 400, BACKGROUND_LONG = 1600; // long side in pixels after re-encoding
const DARK = "#1d1d22", LIGHT = "#f2f2f4";

const chan = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "")); if (!m) return 0;
  const n = parseInt(m[1], 16);
  return 0.2126 * chan(n >> 16 & 255) + 0.7152 * chan(n >> 8 & 255) + 0.0722 * chan(n & 255);
}
export const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const inkFor = (bg) => contrast(bg, LIGHT) >= contrast(bg, DARK) ? LIGHT : DARK;
export const cleanHex = (v, d) => /^#[0-9a-f]{6}$/i.test(String(v || "")) ? String(v).toLowerCase() : d;

export function makeLook(state = {}) {
  const background = cleanHex(state.background, DEFAULT_LOOK.background), accent = cleanHex(state.accent, DEFAULT_LOOK.accent);
  const ink = inkFor(background), accentInk = inkFor(accent), nudges = [];
  if (contrast(background, ink) < 4.5) nudges.push("This background is mid-tone, so small text on it is hard to read. A lighter or darker shade reads better.");
  if (contrast(accent, background) < 1.6) nudges.push("The accent is close to the background, so the page buttons blend in. Pick a colour that stands out more.");
  if (contrast(accent, accentInk) < 4.5) nudges.push("Text on this accent is hard to read. A deeper or paler accent reads better.");
  const look = { background, ink, accent, accentInk, backgroundImage: state.backgroundImage || "", logo: state.logo || "" };
  return { look, nudges };
}

export function lookForFolder(look) {
  if (!look) return undefined;
  return { ...look, backgroundImage: look.backgroundImage ? "look/background.webp" : "", logo: look.logo ? "look/logo.webp" : "" };
}

export async function shrinkPicture(file, long, quality = 0.82) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, long / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * s)), h = Math.max(1, Math.round(bmp.height * s));
  const c = new OffscreenCanvas(w, h); c.getContext("2d").drawImage(bmp, 0, 0, w, h); bmp.close?.();
  return c.convertToBlob({ type: "image/webp", quality });
}

export const LOOKS_KEY = "pagewend.looks", LOOKS_MAX = 8;
export function savedLooks(store) { try { const v = JSON.parse(store.getItem(LOOKS_KEY) || "[]"); return Array.isArray(v) ? v.filter((x) => x && typeof x.name === "string") : []; } catch { return []; } }
export function saveLook(store, name, look) {
  const clean = { name: String(name).slice(0, 60), background: cleanHex(look.background, DEFAULT_LOOK.background), accent: cleanHex(look.accent, DEFAULT_LOOK.accent),
    logo: /^data:image\/webp;base64,/.test(look.logo || "") ? look.logo : "", backgroundImage: /^data:image\/webp;base64,/.test(look.backgroundImage || "") ? look.backgroundImage : "" };
  const list = [clean, ...savedLooks(store).filter((x) => x.name !== clean.name)].slice(0, LOOKS_MAX);
  try { store.setItem(LOOKS_KEY, JSON.stringify(list)); return list; } catch { return null; }
}
