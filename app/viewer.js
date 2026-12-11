import { views, isLandscape, viewLabel } from "./book.js";
import { safeHref, foldText, searchBook } from "./links.js";

export const VIEWER_HELPERS = { isLandscape, views, viewLabel, safeHref, foldText, searchBook };

export const VIEWER_WORDS = {
  prev: "Previous page", next: "Next page", zoomIn: "Zoom in", zoomOut: "Zoom out", pages: "Pages", pagesLabel: "Show all pages",
  search: "Search this book", searchGo: "Search", results: "Search results", none: "No page has those words.", noText: "This book has no text to search: its pages are pictures.",
  some: "{n} pages match.", one: "1 page matches.", close: "Close the search", goTo: "Go to page {n}", open: "Open {href} in a new tab",
  email: "Email {to}", page: "Page {n}", book: "Book", keys: "Arrow keys turn pages. Plus and minus zoom. Escape closes.",
};

export const TURN_MS = { spread: 700, single: 560 };

export function mountViewer(root, book, opts) {
  opts = opts || {};
  var TURN_MS = { spread: 700, single: 560 }; // the same numbers as the exported TURN_MS (the export copies only this function)
  var doc = opts.doc || document, win = opts.win || window, W = opts.words || {};
  var word = function (k, v) { var s = String(W[k] || k); if (v) for (var key in v) s = s.split("{" + key + "}").join(String(v[key])); return s; };
  var pages = book.pages, total = pages.length, rtl = book.rtl === true;
  var srcOf = opts.src || function (i) { return pages[i].file; };
  var media = function (q) { var m = win.matchMedia ? win.matchMedia(q) : null; return m || { matches: false, addEventListener: function () {} }; };
  var phone = media("(max-width: 640px)"), still = media("(prefers-reduced-motion: reduce)");
  var mode = opts.mode || (phone.matches ? "single" : "spread");
  var list = views(pages, mode), at = 0, zoom = 1, ZOOMS = [1, 1.5, 2, 3], turning = null, warm = [], shown = [];
  var make = function (tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };
  var button = function (cls, text, label) { var b = make("button", cls, text); b.type = "button"; if (label) { b.setAttribute("aria-label", label); b.title = label; } return b; };

  root.textContent = "";
  root.classList.add("pw-v");
  if (rtl) { root.classList.add("pw-v--rtl"); root.setAttribute("dir", "rtl"); }
  root.setAttribute("role", "region");
  root.setAttribute("aria-roledescription", "book");
  root.setAttribute("aria-label", String(book.title || word("book")));
  root.tabIndex = 0;

  var top = make("div", "pw-v__bar");
  var form = make("form", "pw-v__search"); form.setAttribute("role", "search");
  var q = make("input", "pw-v__q"); q.type = "search"; q.placeholder = word("search"); q.setAttribute("aria-label", word("search")); q.autocomplete = "off";
  var qGo = button("pw-v__btn", word("searchGo"));
  qGo.type = "submit";
  form.append(q, qGo);
  var zOut = button("pw-v__btn pw-v__zoom", "-", word("zoomOut")), zIn = button("pw-v__btn pw-v__zoom", "+", word("zoomIn"));
  var zLabel = make("span", "pw-v__zl", "100%");
  var tBtn = button("pw-v__btn pw-v__pagesbtn", word("pages"), word("pagesLabel"));
  top.append(form, make("span", "pw-v__tools", null));
  top.lastChild.append(zOut, zLabel, zIn, tBtn);
  var found = make("div", "pw-v__found"); found.hidden = true;
  var foundLine = make("p", "pw-v__foundline"); foundLine.setAttribute("aria-live", "polite");
  var results = make("ol", "pw-v__results"); results.setAttribute("aria-label", word("results"));
  var closeFound = button("pw-v__btn", "x", word("close"));
  found.append(foundLine, closeFound, results);

  var stage = make("div", "pw-v__stage"), bookEl = make("div", "pw-v__book");
  stage.setAttribute("data-scroller", "xy"); // zoomed, the page scrolls inside the stage (task 3115)
  stage.append(bookEl);
  var prev = button("pw-v__btn pw-v__turnbtn pw-v__prev", rtl ? ">" : "<", word("prev")), next = button("pw-v__btn pw-v__turnbtn pw-v__next", rtl ? "<" : ">", word("next"));
  var label = make("p", "pw-v__label"); label.setAttribute("aria-live", "polite");
  var nav = make("div", "pw-v__nav"); nav.append(prev, label, next);
  var strip = make("nav", "pw-v__thumbs"); strip.setAttribute("aria-label", word("pagesLabel"));
  strip.setAttribute("data-scroller", "x"); // a horizontal scroller: thumbnails past its edges are scrolled, not off the page
  strip.hidden = phone.matches;
  tBtn.setAttribute("aria-expanded", String(!strip.hidden));
  var thumbs = [];
  for (var t = 0; t < total; t++) {
    var tb = button("pw-v__thumb", null, word("goTo", { n: t + 1 })), ti = make("img", "pw-v__timg");
    ti.alt = ""; ti.loading = "lazy"; ti.decoding = "async"; ti.width = 80; ti.height = Math.max(1, Math.round(80 * pages[t].height / pages[t].width)); ti.src = srcOf(t);
    tb.append(ti, make("span", "pw-v__tn", t + 1)); tb.dataset.page = String(t);
    thumbs.push(tb); strip.append(tb);
  }
  var hint = make("p", "pw-v__hint", word("keys"));
  var head = make("div", "pw-v__head"), logo = make("img", "pw-v__logo"), htitle = make("p", "pw-v__title"), bgImg = make("img", "pw-v__bgimg");
  logo.alt = ""; bgImg.alt = ""; bgImg.setAttribute("aria-hidden", "true"); head.append(logo, htitle);
  var lookSrc = function (v) { v = String(v || ""); return /^(look\/[a-z0-9-]+\.(webp|png|jpe?g)|data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+\/=]+|blob:[^\s"'<>]+)$/.test(v) ? v : ""; };
  var hex = function (v) { return /^#[0-9a-fA-F]{6}$/.test(String(v || "")) ? String(v) : ""; };
  var css = function (k, v) { if (root.style.setProperty) { if (v) root.style.setProperty(k, v); else root.style.removeProperty(k); } else root.style[k] = v; };
  function setLook(l) {
    l = l || {};
    var bg = hex(l.background), ink = hex(l.ink), ac = hex(l.accent), acInk = hex(l.accentInk), lg = lookSrc(l.logo), bi = lookSrc(l.backgroundImage);
    css("--pw-bg", bg); css("--pw-ink", ink); css("--pw-accent", ac); css("--pw-accent-ink", acInk);
    root.style.background = bg;
    root.classList[bg || bi ? "add" : "remove"]("pw-v--look");
    root.classList[bi ? "add" : "remove"]("pw-v--pic");
    if (lg) { logo.src = lg; logo.hidden = false; } else { logo.removeAttribute("src"); logo.hidden = true; }
    if (bi) { bgImg.src = bi; bgImg.hidden = false; } else { bgImg.removeAttribute("src"); bgImg.hidden = true; }
    htitle.textContent = l.title === false ? "" : String(book.title || "");
    head.hidden = !lg && !htitle.textContent;
  }
  setLook(book.look);
  if (!book.look) head.hidden = true;
  root.append(bgImg, head, top, found, stage, nav, strip, hint);

  function space() {
    var w = stage.clientWidth || 0, h = stage.clientHeight || 0;
    var pad = w > 640 ? 56 : 20; // task 3120: room round the book, as on a table
    return { w: Math.max(200, w ? w - pad : 900), h: Math.max(200, h ? h - pad : 640) };
  }
  function layout(v, into) {
    var room = space(), made = [];
    var lone = false, side = null; // a lone page (the cover, a landscape page, a last page) stands centred
    var sumW = 0, maxH = 0;
    v.forEach(function (i) { sumW += pages[i].width; maxH = Math.max(maxH, pages[i].height); });
    var s = Math.min((lone ? room.w / 2 : room.w) / sumW, room.h / maxH) * zoom;
    v.forEach(function (i, k) { made.push(pageEl(i, s, v.length === 2 ? (k === 0 ? (rtl ? "r" : "l") : (rtl ? "l" : "r")) : (side ? (rtl ? (side === "r" ? "l" : "r") : side) : "c"), into)); });
    return made;
  }
  function spacer(w) { var e = make("div", "pw-v__spacer"); e.style.width = Math.round(w) + "px"; return e; }
  function pageEl(i, s, side, into) {
    var p = pages[i], box = make("div", "pw-v__pg"), img = make("img", "pw-v__img");
    box.dataset.side = side; box.dataset.page = String(i);
    box.style.width = Math.round(p.width * s) + "px"; box.style.height = Math.round(p.height * s) + "px";
    img.src = srcOf(i); img.alt = word("page", { n: i + 1 });
    var ratio = Number(win.devicePixelRatio) > 0 ? Number(win.devicePixelRatio) : 1;
    if (opts.zoomSrc && s * ratio > 1.05) {
      var swap = function (u) { if (!u) return; if (typeof Image !== "function") { img.src = u; return; } var pre = new Image(); pre.decoding = "async"; pre.onload = function () { img.src = u; }; pre.src = u; };
      var zs = opts.zoomSrc(i); if (zs && zs.then) zs.then(swap, function () {}); else swap(zs);
    } img.width = p.width; img.height = p.height; img.draggable = false; img.decoding = "async";
    box.append(img);
    (p.links || []).forEach(function (l) { var a = linkEl(l); if (a) box.append(a); });
    into.append(box);
    return box;
  }
  function linkEl(l) {
    var a = make("a", "pw-v__link"), href = null, n = 0;
    if (typeof l.page === "number" && l.page >= 1 && l.page <= total && Math.floor(l.page) === l.page) n = l.page;
    else href = safeHref(l.href);
    if (!n && !href) return null; // checked again here: a changed book.json cannot add a script link
    var num = function (x) { x = Number(x); return x >= 0 && x <= 1 ? x * 100 : 0; };
    a.style.left = num(l.x) + "%"; a.style.top = num(l.y) + "%"; a.style.width = num(l.w) + "%"; a.style.height = num(l.h) + "%";
    if (n) {
      a.setAttribute("href", "#page-" + n); a.setAttribute("aria-label", word("goTo", { n: n })); a.title = word("goTo", { n: n });
      a.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); goPage(n - 1); });
    } else {
      var lab = /^mailto:/i.test(href) ? word("email", { to: href.slice(7) }) : word("open", { href: href });
      a.setAttribute("href", href); a.setAttribute("rel", "noopener noreferrer"); a.setAttribute("aria-label", lab); a.title = lab;
      if (!/^mailto:/i.test(href)) a.setAttribute("target", "_blank");
      a.addEventListener("click", function (e) { e.stopPropagation(); });
    }
    return a;
  }
  function draw() {
    var v = list[at];
    bookEl.textContent = "";
    shown = layout(v, bookEl);
    bookEl.dataset.count = String(v.length);
    label.textContent = viewLabel(v, total);
    prev.disabled = at === 0; next.disabled = at === list.length - 1;
    thumbs.forEach(function (b, i) { if (v.indexOf(i) >= 0) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    var cur = thumbs[v[0]];
    if (cur && !strip.hidden) thumbTo(cur);
    warm = [];
    [at - 1, at + 1, at + 2].forEach(function (k) { if (k >= 0 && k < list.length) list[k].forEach(function (i) { if (typeof Image === "function") { var im = new Image(); im.decoding = "async"; im.src = srcOf(i); warm.push(im); } }); });
  }
  function thumbTo(b) {
    var sw = strip.clientWidth || 0; if (!sw) return;
    var x = (b.offsetLeft || 0) - (strip.offsetLeft || 0) - (sw - (b.offsetWidth || 0)) / 2;
    if (strip.scrollTo) strip.scrollTo({ left: Math.max(0, x), behavior: still.matches ? "auto" : "smooth" }); else strip.scrollLeft = Math.max(0, x);
  }
  function rectIn(e) { var r = e.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: r.left - s.left + stage.scrollLeft, y: r.top - s.top + stage.scrollTop, w: r.width, h: r.height }; }
  function place(e, r) { e.style.left = r.x + "px"; e.style.top = r.y + "px"; e.style.width = r.w + "px"; e.style.height = r.h + "px"; }
  function face(src, back) { var f = make("div", "pw-v__face" + (back ? " pw-v__face--back" : "")), im = make("img", "pw-v__img"); im.src = src; im.alt = ""; f.append(im, make("div", "pw-v__shade")); return f; }
  function endTurn() { if (!turning) return; var t = turning; turning = null; (t.anims || [t.anim]).forEach(function (a) { try { a.cancel(); } catch (e) {} }); if (t.hide) t.hide.style.visibility = ""; t.layer.remove(); root.classList.remove("pw-v--turning"); }
  function turn(old, d) {
    var motion = !still.matches && typeof bookEl.animate === "function";
    if (!motion) { draw(); return; }
    var geo = (d > 0) !== rtl ? 1 : -1; // 1: the right-hand page lifts and turns to the left
    var lift = null, stay = null;
    old.forEach(function (o) { if (o.side === (geo > 0 ? "r" : "l")) lift = o; else if (o.side === (geo > 0 ? "l" : "r")) stay = o; });
    draw();
    var land = null;
    shown.forEach(function (e) { if (e.dataset.side === (geo > 0 ? "l" : "r")) land = e; });
    var layer = make("div", "pw-v__turn"), anim;
    stage.append(layer);
    var anims = [], hide = null, D = TURN_MS.spread, EASE = "cubic-bezier(.3,.1,.3,1)";
    if (mode === "spread" && !lift && old.length === 1 && old[0].side === "c") lift = old[0]; // the centred cover (or a lone page) turns too
    if (mode === "spread" && !land && shown.length === 1 && shown[0].dataset.side === "c") land = shown[0];
    if (mode === "spread" && lift && land) {
      if (stay) { var keep = face(stay.src, false); keep.className = "pw-v__still"; place(keep, stay.r); layer.append(keep); }
      var lr = rectIn(land), leaf = make("div", "pw-v__leaf"), front = face(lift.src, false), back = face(srcOf(Number(land.dataset.page)), true);
      var dx = geo > 0 ? (lr.x + lr.w) - lift.r.x : lr.x - (lift.r.x + lift.r.w);
      place(leaf, lift.r); leaf.style.transformOrigin = geo > 0 ? "left center" : "right center";
      leaf.append(front, back); layer.append(leaf);
      hide = land; land.style.visibility = "hidden";
      var cast = make("div", "pw-v__cast" + (geo > 0 ? "" : " pw-v__cast--back"));
      place(cast, { x: Math.min(lift.r.x, lr.x), y: Math.min(lift.r.y, lr.y), w: Math.max(lift.r.x + lift.r.w, lr.x + lr.w) - Math.min(lift.r.x, lr.x), h: Math.max(lift.r.h, lr.h) });
      layer.insertBefore(cast, leaf);
      var dir = geo > 0 ? -1 : 1;
      anim = leaf.animate([
        { transform: "translateX(0px) rotateY(0deg)" },
        { transform: "translateX(" + dx / 2 + "px) translateZ(40px) rotateY(" + dir * 90 + "deg)", offset: 0.5 },
        { transform: "translateX(" + dx + "px) rotateY(" + dir * 180 + "deg)" }], { duration: D, easing: EASE });
      anims.push(anim,
        front.lastChild.animate([{ opacity: 0 }, { opacity: 0.5 }], { duration: D / 2, easing: "ease-in", fill: "forwards" }),
        back.lastChild.animate([{ opacity: 0.5 }, { opacity: 0.5, offset: 0.5 }, { opacity: 0 }], { duration: D, easing: "ease-out" }),
        cast.animate([{ opacity: 0, backgroundPosition: "0% 0" }, { opacity: 0.9, offset: 0.45 }, { opacity: 0, backgroundPosition: "100% 0" }], { duration: D, easing: EASE }));
    } else {
      D = TURN_MS.single;
      var sheet = make("div", "pw-v__leaf pw-v__leaf--lift");
      var r0 = old.length ? old[0].r : { x: 0, y: 0, w: 0, h: 0 }, x1 = r0.x, y1 = r0.y, x2 = r0.x + r0.w, y2 = r0.y + r0.h;
      old.forEach(function (o) { x1 = Math.min(x1, o.r.x); y1 = Math.min(y1, o.r.y); x2 = Math.max(x2, o.r.x + o.r.w); y2 = Math.max(y2, o.r.y + o.r.h); });
      place(sheet, { x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
      old.forEach(function (o) { var f = face(o.src, false); place(f, { x: o.r.x - x1, y: o.r.y - y1, w: o.r.w, h: o.r.h }); sheet.append(f); });
      sheet.style.transformOrigin = geo > 0 ? "left center" : "right center";
      layer.append(sheet);
      var shade = make("div", "pw-v__shade"); sheet.append(shade);
      var under = make("div", "pw-v__cast" + (geo > 0 ? "" : " pw-v__cast--back")); place(under, { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }); layer.insertBefore(under, sheet);
      anim = sheet.animate([{ transform: "rotateY(0deg)", opacity: 1 }, { transform: "rotateY(" + (geo > 0 ? -75 : 75) + "deg)", opacity: 1, offset: 0.75 }, { transform: "rotateY(" + (geo > 0 ? -105 : 105) + "deg)", opacity: 0 }], { duration: D, easing: EASE });
      anims.push(anim, shade.animate([{ opacity: 0 }, { opacity: 0.55 }], { duration: D, easing: "ease-in" }),
        under.animate([{ opacity: 0.8 }, { opacity: 0.4, offset: 0.6 }, { opacity: 0 }], { duration: D, easing: "ease-out" }));
    }
    root.classList.add("pw-v--turning");
    turning = { anim: anim, anims: anims, layer: layer, hide: hide };
    var mine = turning;
    anim.onfinish = function () { if (turning === mine) endTurn(); };
  }
  function go(d) {
    var to = Math.min(list.length - 1, Math.max(0, at + d));
    if (to === at) return;
    endTurn();
    if (zoom > 1) { zoom = 1; stage.classList.remove("pw-v__stage--zoomed"); stage.scrollTop = 0; stage.scrollLeft = 0; zLabel.textContent = "100%"; zIn.disabled = false; zOut.disabled = true; draw(); } // a turn always shows the whole page
    var old = shown.map(function (e) { return { side: e.dataset.side, src: srcOf(Number(e.dataset.page)), r: rectIn(e) }; });
    at = to;
    turn(old, d);
  }
  function goView(v) { endTurn(); at = Math.min(list.length - 1, Math.max(0, v)); draw(); }
  function goPage(i) { for (var v = 0; v < list.length; v++) if (list[v].indexOf(i) >= 0) return goView(v); }
  function setZoom(z) {
    zoom = Math.min(ZOOMS[ZOOMS.length - 1], Math.max(1, z));
    stage.classList.toggle("pw-v__stage--zoomed", zoom > 1);
    zLabel.textContent = Math.round(zoom * 100) + "%";
    zIn.disabled = zoom >= ZOOMS[ZOOMS.length - 1]; zOut.disabled = zoom <= 1;
    endTurn(); draw();
  }
  function zoomStep(d) { var k = ZOOMS.indexOf(zoom); setZoom(ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, (k < 0 ? 0 : k) + d))]); }
  function setMode(m) { var first = list[at][0]; mode = m; list = views(pages, mode); goPage(first); }
  function search(text) {
    var hits = searchBook(pages, text, 50);
    results.textContent = "";
    if (foldText(text).trim().length < 2) { found.hidden = true; return hits; }
    found.hidden = false;
    var anyText = pages.some(function (p) { return typeof p.text === "string" && p.text.trim() !== ""; });
    foundLine.textContent = hits.length ? (hits.length === 1 ? word("one") : word("some", { n: hits.length })) : anyText ? word("none") : word("noText");
    hits.forEach(function (h) {
      var li = make("li"), b = button("pw-v__hit"), mark = make("mark", null, h.match);
      b.append(make("strong", null, word("page", { n: h.page + 1 }) + ": "), doc.createTextNode(h.before), mark, doc.createTextNode(h.after));
      b.addEventListener("click", function () { goPage(h.page); });
      li.append(b); results.append(li);
    });
    return hits;
  }
  function closeSearch() { found.hidden = true; results.textContent = ""; q.value = ""; }

  prev.addEventListener("click", function () { go(-1); });
  next.addEventListener("click", function () { go(1); });
  zIn.addEventListener("click", function () { zoomStep(1); });
  zOut.addEventListener("click", function () { zoomStep(-1); });
  tBtn.addEventListener("click", function () { strip.hidden = !strip.hidden; tBtn.setAttribute("aria-expanded", String(!strip.hidden)); if (!strip.hidden) draw(); });
  thumbs.forEach(function (b, i) { b.addEventListener("click", function () { goPage(i); }); });
  form.addEventListener("submit", function (e) { e.preventDefault(); search(q.value); });
  q.addEventListener("input", function () { if (!q.value) closeSearch(); });
  closeFound.addEventListener("click", function () { closeSearch(); q.focus(); });
  var down = null, swiped = false;
  stage.addEventListener("pointerdown", function (e) { down = { x: e.clientX, y: e.clientY }; swiped = false; });
  stage.addEventListener("pointerup", function (e) {
    if (!down) return;
    var dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
    if (zoom === 1 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; go((dx < 0) !== rtl ? 1 : -1); }
  });
  stage.addEventListener("click", function (e) {
    if (swiped) { swiped = false; return; }
    if (zoom > 1) return;
    var r = stage.getBoundingClientRect(), left = e.clientX < r.left + r.width / 2;
    go(left !== rtl ? -1 : 1);
  });
  root.addEventListener("keydown", function (e) {
    var k = e.key, inField = e.target === q;
    if (k === "Escape") { if (!found.hidden || q.value) closeSearch(); else if (zoom > 1) setZoom(1); e.preventDefault(); return; }
    if (inField) return;
    if (k === "ArrowRight") go(rtl ? -1 : 1);
    else if (k === "ArrowLeft") go(rtl ? 1 : -1);
    else if (k === "PageDown") go(1);
    else if (k === "PageUp") go(-1);
    else if (k === "Home") goView(0);
    else if (k === "End") goView(list.length - 1);
    else if (k === "+" || k === "=") zoomStep(1);
    else if (k === "-" || k === "_") zoomStep(-1);
    else return;
    e.preventDefault();
  });
  phone.addEventListener("change", function (m) { setMode(m.matches ? "single" : "spread"); });
  var queued = false;
  if (win.addEventListener) win.addEventListener("resize", function () { if (queued) return; queued = true; (win.requestAnimationFrame || setTimeout)(function () { queued = false; endTurn(); draw(); }); });
  setZoom(1);
  return {
    setLook: setLook, go: go, goPage: goPage, goView: goView, setMode: setMode, setZoom: setZoom, search: search,
    turnMs: TURN_MS, get view() { return list[at].slice(); }, get mode() { return mode; }, get zoom() { return zoom; }, get turning() { return !!turning; },
  };
}
