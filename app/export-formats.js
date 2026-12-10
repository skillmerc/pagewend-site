import { bookJson } from "./book.js";
import { viewerJs, PAGE_CSS, slugName, folderFiles, bodyStyle } from "./book-files.js";
import { exportPlan } from "./export-size.js";
import { crc32 } from "./zip.js";

export class NeedPro extends Error { constructor(format) { super(`${format} needs Pro`); this.name = "NeedPro"; this.format = format; } }
const must = (format, pro) => { if (!exportPlan(format, pro).ok) throw new NeedPro(format); };

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const SLICE = 3 * 64 * 1024; // bytes of page per chunk: a multiple of 3, so the base64 pieces join without padding

function base64(bytes) {
  if (typeof bytes.toBase64 === "function") return bytes.toBase64();
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
async function bytesOf(p) {
  if (p.bytes) return p.bytes instanceof Uint8Array ? p.bytes : new Uint8Array(p.bytes);
  if (p.blob) return new Uint8Array(await p.blob.arrayBuffer());
  if (typeof p.read === "function") return p.read();
  return new Uint8Array(0);
}

function lookInline(look, pics = {}) {
  if (!look) return undefined;
  const uri = (b) => b ? `data:image/webp;base64,${base64(b instanceof Uint8Array ? b : new Uint8Array(b))}` : "";
  return { ...look, logo: look.logo && pics.logo ? uri(pics.logo) : "", backgroundImage: look.backgroundImage && pics.background ? uri(pics.background) : "" };
}

const SINGLE_SRC = `  var pwUrls = [];
  var pwSrc = function (i) {
    if (pwUrls[i]) return pwUrls[i];
    var el = document.getElementById("pw-p-" + (i + 1)), text = el ? el.textContent.replace(/\\s+/g, "") : "", bytes;
    if (typeof Uint8Array.fromBase64 === "function") bytes = Uint8Array.fromBase64(text);
    else { var bin = atob(text); bytes = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k); }
    pwUrls[i] = URL.createObjectURL(new Blob([bytes], { type: "image/webp" }));
    if (el) el.remove();
    return pwUrls[i];
  };
`;
export const SINGLE_VIEWER_JS = viewerJs(SINGLE_SRC, ", src: pwSrc");
export const SINGLE_CSP = "default-src 'none'; img-src blob: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";

export async function* singleFileChunks(title, pages, opts = {}) {
  must("single-file", opts.pro);
  const json = bookJson(title, pages, { ...opts, look: lookInline(opts.look, opts.lookFiles) }), data = JSON.stringify(json).replace(/</g, "\\u003c");
  yield `<!doctype html>
<html lang="en"${json.rtl ? ' dir="rtl"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${SINGLE_CSP}">
<meta name="referrer" content="no-referrer">
<title>${esc(json.title)}</title>
<style>
${(PAGE_CSS + String(opts.css || "")).replace(/<\/style/gi, "<\\/style")}
</style>
</head>
<body${bodyStyle(json.look)}>
<main id="pw-book"${json.rtl ? ' dir="rtl"' : ""}></main>

<script type="application/json" id="pw-book-data">${data}</script>
`;
  for (let i = 0; i < pages.length; i++) {
    const bytes = await bytesOf(pages[i]);
    yield `<script type="application/octet-stream" id="pw-p-${i + 1}">`;
    for (let at = 0; at < bytes.length; at += SLICE) yield base64(bytes.subarray(at, at + SLICE)) + "\n";
    yield "</script>\n";
  }
  yield `<script>\n${SINGLE_VIEWER_JS.replace(/<\/script/gi, "<\\/script")}</script>\n</body>\n</html>\n`;
}

export async function chunksToBlob(chunks, type = "text/html", every = 4 * 1024 * 1024) {
  const parts = []; let batch = [], held = 0;
  for await (const c of chunks) {
    batch.push(c); held += c.length;
    if (held >= every) { parts.push(new Blob(batch)); batch = []; held = 0; }
  }
  if (batch.length) parts.push(new Blob(batch));
  return new Blob(parts, { type });
}

export function pluginNames(title, pages) {
  let check = crc32(new TextEncoder().encode(JSON.stringify(bookJson(title, pages.map((p) => ({ ...p, bytes: undefined, blob: undefined }))))));
  for (const p of pages) check = (Math.imul(check ^ (p.crc ?? 0), 2654435761) ^ Number(p.size ?? p.bytes?.length ?? p.blob?.size ?? 0)) >>> 0;
  const base = slugName(title).slice(0, 24).replace(/-+$/, "") || "book", hex = check.toString(16).padStart(8, "0").slice(0, 6);
  const slug = `pagewend-${base}-${hex}`, prefix = slug.replace(/-/g, "_");
  return { slug, prefix, shortcode: prefix };
}

export const phpSafeTitle = (s) => String(s || "Book").normalize("NFC").replace(/[^\p{L}\p{N} .,:;()&!?+-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "Book";

export function pluginPhp(title, names, version = "1.0.0") {
  const T = phpSafeTitle(title), { slug, prefix, shortcode } = names;
  return `<?php
/**
 * Plugin Name: Pagewend book: ${T}
 * Description: Shows the book "${T}" as a page-turn book in any page or post with the shortcode [${shortcode}]. Made with Pagewend by SKILLMERC.
 * Version: ${version}
 * Requires at least: 5.0
 * Requires PHP: 7.0
 * Author: SKILLMERC
 * Author URI: https://pagewend.skillmerc.com/
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: ${slug}
 */

defined( 'ABSPATH' ) || exit;

/**
 * [${shortcode}] or [${shortcode} height="600px"]: the book in an iframe of this plugin's own book/index.html.
 * Height takes digits plus px or vh only; anything else falls back to 80vh.
 */
function ${prefix}_shortcode( $atts ) {
	$atts   = shortcode_atts( array( 'height' => '80vh' ), $atts, '${shortcode}' );
	$height = '80vh';
	if ( is_string( $atts['height'] ) && preg_match( '/^([1-9][0-9]{1,3})(px|vh)$/', $atts['height'], $m ) ) {
		$height = $m[1] . $m[2];
	}
	$src = plugins_url( 'book/index.html', __FILE__ );
	return '<iframe class="${slug}" src="' . esc_url( $src ) . '" title="' . esc_attr( '${T}' ) . '" style="display:block;width:100%;height:' . esc_attr( $height ) . ';border:0" loading="lazy" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer"></iframe>';
}
add_shortcode( '${shortcode}', '${prefix}_shortcode' );
`;
}

export function pluginReadme(title, names, version = "1.0.0") {
  const T = phpSafeTitle(title), { shortcode } = names;
  return `=== Pagewend book: ${T} ===
Contributors: skillmerc
Tags: flipbook, book, catalog, page turn
Requires at least: 5.0
Requires PHP: 7.0
Stable tag: ${version}
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

The book "${T}" as a page-turn book in any page or post.

== Description ==

This plugin carries one book: its pages, its links and its text for search, and the viewer that turns the pages. Put the shortcode [${shortcode}] in a page or post and the book shows there.

The plugin makes no request to anyone, adds no settings page, stores nothing in your database and writes no files.

== Installation ==

1. In WordPress go to Plugins > Add New > Upload Plugin, choose this ZIP and press Install Now.
2. Press Activate.
3. Put [${shortcode}] in any page or post. To set the height: [${shortcode} height="600px"] (px or vh).

== Frequently Asked Questions ==

= Can people see the pages? =

Yes. The pages are pictures in your plugins folder, like any picture on your website, and readers can save them. The original PDF is never included.

= What is left when I delete the plugin? =

Nothing. It keeps no settings, no database rows and no files outside its own folder, and WordPress deletes that folder.

= Can I add a second book? =

Yes. Each book's plugin has its own name and shortcode, so two books sit side by side.

== Changelog ==

= ${version} =
* The book "${T}".
`;
}

const SILENCE = "<?php\n// Silence is golden.\n";

export async function wordpressFiles(title, pages, opts = {}) {
  must("wordpress", opts.pro);
  const full = [];
  for (const p of pages) { const bytes = await bytesOf(p); full.push({ ...p, bytes, crc: crc32(bytes), size: bytes.length }); }
  const names = pluginNames(title, full), enc = new TextEncoder(), { slug } = names;
  const files = [
    { name: `${slug}/${slug}.php`, data: enc.encode(pluginPhp(title, names)) },
    { name: `${slug}/readme.txt`, data: enc.encode(pluginReadme(title, names)) },
    { name: `${slug}/index.php`, data: enc.encode(SILENCE) },
    { name: `${slug}/book/index.php`, data: enc.encode(SILENCE) },
    { name: `${slug}/book/pages/index.php`, data: enc.encode(SILENCE) },
    ...folderFiles(title, full, `${slug}/book`, opts),
  ];
  return { files, names };
}
