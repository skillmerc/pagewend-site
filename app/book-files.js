import { bookJson } from "./book.js";
import { mountViewer, VIEWER_HELPERS, VIEWER_WORDS } from "./viewer.js";
import { lookForFolder } from "./look.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const helperSource = () => Object.entries(VIEWER_HELPERS).map(([name, fn]) => {
  const src = fn.toString();
  return /^function[\s*]/.test(src) ? src : `const ${name} = ${src};`;
}).join("\n");

export const viewerJs = (pre = "", extra = "") => `// Pagewend book viewer. Made by SKILLMERC. Runs from any folder or file:// with nothing else: no network request of any kind.
(function () {
  "use strict";
${helperSource()}
${mountViewer.toString()}
${pre}  const book = JSON.parse(document.getElementById("pw-book-data").textContent);
  mountViewer(document.getElementById("pw-book"), book, { words: ${JSON.stringify(VIEWER_WORDS)}${extra} });
})();
`;
export const VIEWER_JS = viewerJs();

export const PAGE_CSS = `html,body{margin:0;min-height:100%;background:#121215;color:#f5f5f6}
body{display:flex;flex-direction:column;height:100vh;height:100dvh;min-height:420px;padding:12px;box-sizing:border-box}
#pw-book{flex:1;min-height:0}
.pw-made{margin:8px 0 0;font:12px system-ui,sans-serif;opacity:.55;text-align:center}
`;

export const bodyStyle = (look) => look && /^#[0-9a-f]{6}$/i.test(look.background || "") && /^#[0-9a-f]{6}$/i.test(look.ink || "") ? ` style="background:${look.background};color:${look.ink}"` : "";

export function indexHtml(json) {
  const data = JSON.stringify(json).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en"${json.rtl ? ' dir="rtl"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>${esc(json.title)}</title>
<link rel="stylesheet" href="viewer.css">
</head>
<body${bodyStyle(json.look)}>
<main id="pw-book"${json.rtl ? ' dir="rtl"' : ""}></main>

<script type="application/json" id="pw-book-data">${data}</script>
<script src="viewer.js"></script>
</body>
</html>
`;
}

export function folderFiles(title, pages, folder = "book", opts = {}) {
  const enc = new TextEncoder(), json = bookJson(title, pages, { ...opts, look: lookForFolder(opts.look) });
  const files = [
    { name: `${folder}/index.html`, data: enc.encode(indexHtml(json)) },
    { name: `${folder}/viewer.js`, data: enc.encode(VIEWER_JS) },
    { name: `${folder}/viewer.css`, data: enc.encode(PAGE_CSS + String(opts.css || "")) },
    { name: `${folder}/book.json`, data: enc.encode(JSON.stringify(json, null, 2) + "\n") },
  ];
  json.pages.forEach((p, i) => files.push({ name: `${folder}/${p.file}`, data: pages[i].bytes }));
  const pics = opts.lookFiles || {}; // task 3106: the picked logo and background picture, re-encoded on this device
  if (json.look?.logo && pics.logo) files.push({ name: `${folder}/look/logo.webp`, data: pics.logo });
  if (json.look?.backgroundImage && pics.background) files.push({ name: `${folder}/look/background.webp`, data: pics.background });
  return files;
}

export const slugName = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "book";
