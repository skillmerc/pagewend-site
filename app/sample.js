export const SAMPLE_NAME = "Larkholt Home catalog";
export const SAMPLE_PAGES = 32;
const W = 595, H = 842;
const SHOP = "https://example.com/larkholt/";
export const SAMPLE_MAIL = "mailto:orders@example.com";

const C = { paper: [0.98, 0.96, 0.92], ink: [0.13, 0.12, 0.11], soft: [0.42, 0.39, 0.35], clay: [0.76, 0.42, 0.29], sage: [0.53, 0.62, 0.5], ochre: [0.86, 0.66, 0.29], blue: [0.29, 0.42, 0.56], plum: [0.47, 0.3, 0.42], sand: [0.88, 0.81, 0.69], white: [1, 1, 1] };
const ROOMS = [
  { name: "Kitchen", tone: "clay", line: "Things that earn their place by the stove.", items: [["Stoneware mug", "mug", 14], ["Mixing bowl", "bowl", 32], ["Spice jars, set of 3", "jar", 24], ["Oak spoon set", "spoon", 18], ["Linen tea towel", "towel", 12], ["Enamel pot", "pot", 46]] },
  { name: "Table", tone: "ochre", line: "Set it once, keep it for years.", items: [["Dinner plate", "plate", 16], ["Water carafe", "vase", 28], ["Beeswax candles, pair", "candle", 15], ["Napkins, set of 4", "towel", 22], ["Serving board", "board", 34], ["Glass tumbler", "cup", 9]] },
  { name: "Living", tone: "sage", line: "Soft light, good cushions, room to read.", items: [["Wool cushion", "pillow", 38], ["Floor lamp", "lamp", 129], ["Throw blanket", "towel", 74], ["Fern in clay pot", "plant", 26], ["Side table", "stool", 89], ["Bud vase", "vase", 19]] },
  { name: "Bedroom", tone: "blue", line: "Calm colours and cool cotton.", items: [["Cotton duvet cover", "pillow", 96], ["Bedside lamp", "lamp", 58], ["Linen pillowcases", "pillow", 34], ["Wall shelf", "board", 42], ["Alarm clock", "clock", 27], ["Storage basket", "bowl", 31]] },
  { name: "Bath", tone: "plum", line: "Thick towels and quiet mornings.", items: [["Bath towel", "towel", 29], ["Soap dish", "plate", 11], ["Bath mat", "board", 36], ["Glass bottle", "vase", 13], ["Laundry basket", "bowl", 44], ["Hand towels, pair", "towel", 21]] },
  { name: "Garden", tone: "sage", line: "For the step, the balcony and the bed.", items: [["Terracotta pot", "pot", 17], ["Watering can", "jar", 33], ["Garden stool", "stool", 49], ["Herb trio", "plant", 22], ["Lantern", "candle", 39], ["Seed tin", "jar", 8]] },
];
export const roomPage = (r) => 4 + r * 4;

const f = (n) => Number(n.toFixed(2));
const esc = (s) => String(s).replace(/[\\()]/g, (m) => "\\" + m);
const rgb = (c, op = "rg") => `${C[c].join(" ")} ${op} `;
const rect = (x, y, w, h, c) => rgb(c) + `${f(x)} ${f(y)} ${f(w)} ${f(h)} re f `;
const K = 0.5523;
const oval = (cx, cy, rx, ry, c) => rgb(c) + `${f(cx + rx)} ${f(cy)} m ${f(cx + rx)} ${f(cy + ry * K)} ${f(cx + rx * K)} ${f(cy + ry)} ${f(cx)} ${f(cy + ry)} c ${f(cx - rx * K)} ${f(cy + ry)} ${f(cx - rx)} ${f(cy + ry * K)} ${f(cx - rx)} ${f(cy)} c ${f(cx - rx)} ${f(cy - ry * K)} ${f(cx - rx * K)} ${f(cy - ry)} ${f(cx)} ${f(cy - ry)} c ${f(cx + rx * K)} ${f(cy - ry)} ${f(cx + rx)} ${f(cy - ry * K)} ${f(cx + rx)} ${f(cy)} c f `;
const poly = (pts, c) => rgb(c) + pts.map((p, i) => `${f(p[0])} ${f(p[1])} ${i ? "l" : "m"}`).join(" ") + " h f ";
const text = (x, y, size, s, c = "ink", bold = false) => rgb(c) + `BT /${bold ? "F2" : "F1"} ${size} Tf ${f(x)} ${f(y)} Td (${esc(s)}) Tj ET `;

function draw(kind, x, y, s, tone) {
  const cx = x + s / 2;
  switch (kind) {
    case "mug": return rect(x + s * 0.2, y + s * 0.15, s * 0.45, s * 0.55, tone) + oval(x + s * 0.72, y + s * 0.43, s * 0.12, s * 0.14, tone) + oval(x + s * 0.72, y + s * 0.43, s * 0.06, s * 0.08, "sand");
    case "bowl": return poly([[x + s * 0.1, y + s * 0.55], [x + s * 0.9, y + s * 0.55], [x + s * 0.7, y + s * 0.2], [x + s * 0.3, y + s * 0.2]], tone) + rect(x + s * 0.1, y + s * 0.55, s * 0.8, s * 0.05, "ink");
    case "jar": return rect(x + s * 0.28, y + s * 0.15, s * 0.44, s * 0.5, tone) + rect(x + s * 0.32, y + s * 0.65, s * 0.36, s * 0.08, "ink") + rect(x + s * 0.34, y + s * 0.3, s * 0.32, s * 0.12, "paper");
    case "spoon": return oval(cx, y + s * 0.7, s * 0.12, s * 0.16, tone) + rect(cx - s * 0.03, y + s * 0.12, s * 0.06, s * 0.45, tone);
    case "towel": return rect(x + s * 0.2, y + s * 0.15, s * 0.6, s * 0.6, tone) + rect(x + s * 0.2, y + s * 0.25, s * 0.6, s * 0.05, "paper") + rect(x + s * 0.2, y + s * 0.62, s * 0.6, s * 0.05, "paper");
    case "pot": return poly([[x + s * 0.2, y + s * 0.62], [x + s * 0.8, y + s * 0.62], [x + s * 0.7, y + s * 0.15], [x + s * 0.3, y + s * 0.15]], tone) + rect(x + s * 0.15, y + s * 0.62, s * 0.7, s * 0.1, tone);
    case "plate": return oval(cx, y + s * 0.45, s * 0.38, s * 0.38, tone) + oval(cx, y + s * 0.45, s * 0.25, s * 0.25, "paper");
    case "vase": return oval(cx, y + s * 0.35, s * 0.2, s * 0.22, tone) + rect(cx - s * 0.07, y + s * 0.5, s * 0.14, s * 0.25, tone);
    case "candle": return rect(x + s * 0.3, y + s * 0.15, s * 0.12, s * 0.5, tone) + rect(x + s * 0.58, y + s * 0.15, s * 0.12, s * 0.5, tone) + oval(x + s * 0.36, y + s * 0.72, s * 0.03, s * 0.06, "ochre") + oval(x + s * 0.64, y + s * 0.72, s * 0.03, s * 0.06, "ochre");
    case "board": return rect(x + s * 0.12, y + s * 0.3, s * 0.76, s * 0.3, tone) + oval(x + s * 0.8, y + s * 0.45, s * 0.06, s * 0.06, "paper");
    case "cup": return poly([[x + s * 0.3, y + s * 0.72], [x + s * 0.7, y + s * 0.72], [x + s * 0.64, y + s * 0.15], [x + s * 0.36, y + s * 0.15]], tone);
    case "pillow": return rect(x + s * 0.12, y + s * 0.25, s * 0.76, s * 0.45, tone) + oval(cx, y + s * 0.47, s * 0.08, s * 0.08, "paper");
    case "lamp": return poly([[x + s * 0.3, y + s * 0.82], [x + s * 0.7, y + s * 0.82], [x + s * 0.8, y + s * 0.6], [x + s * 0.2, y + s * 0.6]], tone) + rect(cx - s * 0.02, y + s * 0.15, s * 0.04, s * 0.45, "ink") + rect(x + s * 0.32, y + s * 0.1, s * 0.36, s * 0.05, "ink");
    case "plant": return oval(x + s * 0.38, y + s * 0.62, s * 0.12, s * 0.2, "sage") + oval(x + s * 0.62, y + s * 0.62, s * 0.12, s * 0.2, "sage") + oval(cx, y + s * 0.72, s * 0.1, s * 0.18, "sage") + poly([[x + s * 0.3, y + s * 0.45], [x + s * 0.7, y + s * 0.45], [x + s * 0.64, y + s * 0.12], [x + s * 0.36, y + s * 0.12]], tone === "sage" ? "clay" : tone);
    case "stool": return rect(x + s * 0.2, y + s * 0.58, s * 0.6, s * 0.1, tone) + rect(x + s * 0.26, y + s * 0.12, s * 0.06, s * 0.46, tone) + rect(x + s * 0.68, y + s * 0.12, s * 0.06, s * 0.46, tone);
    case "clock": return oval(cx, y + s * 0.45, s * 0.32, s * 0.32, tone) + oval(cx, y + s * 0.45, s * 0.26, s * 0.26, "paper") + rect(cx - s * 0.015, y + s * 0.45, s * 0.03, s * 0.2, "ink") + rect(cx, y + s * 0.435, s * 0.15, s * 0.03, "ink");
    default: return rect(x + s * 0.2, y + s * 0.2, s * 0.6, s * 0.6, tone);
  }
}
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const foot = (n) => rect(0, 0, W, 34, "sand") + text(40, 13, 9, "Larkholt Home", "soft", true) + text(W - 60, 13, 9, String(n), "soft");

export function samplePages() {
  const pages = [];
  const page = (ops, links = []) => pages.push({ ops, links });
  page(rect(0, 0, W, H, "paper") + rect(0, 380, W, 462, "clay") + oval(430, 640, 110, 110, "ochre") + rect(70, 520, 160, 200, "sand") + draw("vase", 300, 430, 150, "blue") +
    text(48, 300, 46, "Larkholt Home", "ink", true) + text(48, 262, 18, "Homeware for every room. Autumn catalog.", "soft") +
    text(48, 120, 12, "32 pages. Prices in US dollars, delivery included.", "soft") + text(48, 96, 12, "larkholt shop: example.com/larkholt", "clay", true), [{ rect: [44, 88, 300, 110], uri: SHOP }]);
  let ops = rect(0, 0, W, H, "paper") + text(48, 760, 30, "Inside", "ink", true), links = [];
  const rows = ROOMS.map((r, i) => [r.name, roomPage(i), r.tone]).concat([["Care guide", 28, "soft"], ["Gift cards", 29, "ochre"], ["How to order", 30, "blue"], ["Index", 31, "soft"]]);
  rows.forEach(([name, n, tone], i) => { const y = 690 - i * 52; ops += rect(48, y - 8, 10, 30, tone) + text(72, y, 20, name, "ink") + text(430, y, 14, `see page ${n}`, "clay", true); links.push({ rect: [44, y - 12, 551, y + 26], toPage: n }); });
  page(ops + foot(2), links);
  page(rect(0, 0, W, H, "paper") + rect(48, 470, 499, 300, "sage") + draw("plant", 200, 490, 200, "clay") + text(48, 410, 26, "Made to be used", "ink", true) +
    [["We are a shop of everyday things: mugs you reach for first,"], ["towels that get softer, lamps that make a room warm."], ["Everything here is on our website with more photos and sizes."], ["Questions about an order? Write to orders@example.com."]].map(([s], i) => text(48, 370 - i * 24, 13, s, "soft")).join("") +
    text(48, 250, 13, "Write to us", "clay", true) + text(48, 220, 13, "Start with the kitchen: see page 4", "clay", true) + foot(3), [{ rect: [44, 242, 160, 262], uri: SAMPLE_MAIL }, { rect: [44, 212, 300, 232], toPage: 4 }]);
  ROOMS.forEach((room, r) => {
    const n0 = roomPage(r);
    page(rect(0, 0, W, H, room.tone) + oval(W - 80, 120, 200, 200, "paper") + draw(room.items[0][1], 300, 60, 230, room.tone === "sage" ? "clay" : "sage") +
      text(48, 640, 54, room.name, "white", true) + text(48, 600, 16, room.line, "white") + text(48, 560, 13, `${room.items.length} things, pages ${n0 + 1} to ${n0 + 3}`, "white") + foot(n0));
    for (let k = 0; k < 3; k++) {
      const n = n0 + 1 + k; let o = rect(0, 0, W, H, "paper"), l = [];
      room.items.slice(k * 2, k * 2 + 2).forEach(([name, kind, price], j) => {
        const y = j ? 60 : 450;
        o += rect(48, y, 499, 330, j ? "sand" : "white") + draw(kind, 70, y + 40, 250, room.tone) + text(340, y + 260, 20, name, "ink", true) + text(340, y + 228, 16, `$${price}`, room.tone, true) +
          text(340, y + 196, 11, `${room.name} / ${kind === "towel" ? "cotton and linen" : "made to last"}`, "soft") + rect(340, y + 120, 170, 36, "ink") + text(356, y + 133, 12, "Order on our website", "white", true);
        l.push({ rect: [340, y + 120, 510, y + 156], uri: `${SHOP}${slug(name)}` });
      });
      if (k === 2) { o += text(48, 420, 11, r < ROOMS.length - 1 ? `Next: ${ROOMS[r + 1].name}, see page ${roomPage(r + 1)}` : "Looking after it: see page 28", "clay", true); l.push({ rect: [44, 412, 330, 432], toPage: r < ROOMS.length - 1 ? roomPage(r + 1) : 28 }); }
      page(o + foot(n), l);
    }
  });
  page(rect(0, 0, W, H, "paper") + text(48, 760, 30, "Care guide", "ink", true) + [["Stoneware", "Dishwasher safe. Let it cool before cold water."], ["Linen and cotton", "Wash at 40. Dry flat, it softens with every wash."], ["Oak", "Hand wash. Oil it once a month."], ["Enamel", "Warm water, no scouring pads."], ["Terracotta", "Soak a new pot for an hour before planting."]]
    .map(([a, b], i) => rect(48, 650 - i * 110, 8, 70, "sage") + text(70, 700 - i * 110, 16, a, "ink", true) + text(70, 676 - i * 110, 12, b, "soft")).join("") + foot(28));
  page(rect(0, 0, W, H, "ochre") + rect(98, 380, 400, 240, "paper") + rect(98, 560, 400, 60, "clay") + text(120, 470, 28, "Gift card", "ink", true) + text(120, 436, 14, "$25, $50 or $100. Sent by email.", "soft") +
    rect(120, 400, 180, 30, "ink") + text(134, 410, 12, "Buy a gift card", "white", true) + foot(29), [{ rect: [120, 400, 300, 430], uri: `${SHOP}gift-cards` }]);
  page(rect(0, 0, W, H, "paper") + text(48, 760, 30, "How to order", "ink", true) + [["1", "Find the thing you like in this book."], ["2", "Press its \"Order on our website\" button."], ["3", "Or write to orders@example.com with the names."]]
    .map(([a, b], i) => oval(64, 676 - i * 80, 18, 18, "blue") + text(59, 670 - i * 80, 14, a, "white", true) + text(96, 670 - i * 80, 15, b, "ink")).join("") +
    rect(48, 380, 220, 40, "blue") + text(64, 394, 13, "Email orders@example.com", "white", true) + rect(300, 380, 200, 40, "ink") + text(316, 394, 13, "Visit our shop", "white", true) + foot(30),
  [{ rect: [48, 380, 268, 420], uri: SAMPLE_MAIL }, { rect: [300, 380, 500, 420], uri: SHOP }]);
  ops = rect(0, 0, W, H, "paper") + text(48, 760, 30, "Index", "ink", true); links = [];
  const all = ROOMS.flatMap((room, r) => room.items.map(([name], i) => [name, roomPage(r) + 1 + Math.floor(i / 2)])).sort((a, b) => a[0].localeCompare(b[0]));
  all.forEach(([name, n], i) => { const col = i < 18 ? 0 : 1, row = i % 18, x = 48 + col * 260, y = 710 - row * 34; ops += text(x, y, 12, name, "ink") + text(x + 190, y, 12, `p. ${n}`, "clay", true); links.push({ rect: [x - 4, y - 8, x + 240, y + 18], toPage: n }); });
  page(ops + foot(31), links);
  page(rect(0, 0, W, H, "ink") + oval(W / 2, 520, 120, 120, "clay") + draw("mug", W / 2 - 80, 440, 160, "sand") + text(48, 280, 30, "Larkholt Home", "white", true) +
    text(48, 246, 14, "example.com/larkholt", "ochre", true) + text(48, 220, 14, "orders@example.com", "ochre", true) + text(48, 120, 10, "An invented shop, made by SKILLMERC to show a Pagewend book.", "sand") + text(48, 180, 12, "Back to the start: see page 1", "sand", true),
  [{ rect: [44, 240, 260, 262], uri: SHOP }, { rect: [44, 214, 260, 236], uri: SAMPLE_MAIL }, { rect: [44, 172, 280, 194], toPage: 1 }]);
  return pages;
}

export function catalogPdf() {
  const objs = [], add = (s) => { objs.push(s); return objs.length; };
  const root = add(null), tree = add(null), f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"), f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
  const list = samplePages(), kids = list.map(() => add(null));
  list.forEach((p, i) => {
    const content = add(`<< /Length ${p.ops.length} >>\nstream\n${p.ops}\nendstream`);
    const refs = p.links.map((l) => add(`<< /Type /Annot /Subtype /Link /Rect [${l.rect.join(" ")}] /Border [0 0 0] ` + (l.toPage ? `/Dest [${kids[l.toPage - 1]} 0 R /Fit]` : `/A << /S /URI /URI (${esc(l.uri)}) >>`) + " >>"));
    objs[kids[i] - 1] = `<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${content} 0 R${refs.length ? ` /Annots [${refs.map((r) => `${r} 0 R`).join(" ")}]` : ""} >>`;
  });
  objs[root - 1] = `<< /Type /Catalog /Pages ${tree} 0 R >>`;
  objs[tree - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${list.length} >>`;
  let out = "%PDF-1.4\n", offsets = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root ${root} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return bytes;
}
