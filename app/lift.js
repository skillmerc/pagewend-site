export const LIFT_MS = 320; // task 3127: inside the spec's 250 to 350 ms, long enough to read as a lift and a turn
export const LIFT_EASE = "cubic-bezier(.2,.7,.2,1)"; // an ease out

export const RISE = 0.22, GROW = 0.08, TURN = 62;
export function liftFrames(from, to) {
  const dx = to.left - from.left, dy = to.top - from.top, sx = to.width / from.width, sy = to.height / from.height;
  const rise = Math.max(36, from.height * RISE);
  const at = (f, up, grow, turn) => `perspective(${Math.round(Math.max(600, from.width * 4))}px) translate(${(dx * f).toFixed(1)}px,${(dy * f - up).toFixed(1)}px) scale(${((1 + (sx - 1) * f) * (1 + grow)).toFixed(3)},${((1 + (sy - 1) * f) * (1 + grow)).toFixed(3)}) rotateY(${-Math.round(turn * 10) / 10}deg)`;
  return [
    { transform: at(0, 0, 0, 0), boxShadow: "0 6px 18px rgba(0,0,0,.25)", easing: "cubic-bezier(.3,.8,.4,1)" },
    { transform: at(0.2, rise, GROW, TURN * 0.45), boxShadow: "0 34px 64px rgba(0,0,0,.45)", offset: 0.3, easing: "ease-in-out" },
    { transform: at(0.6, rise * 0.8, GROW, TURN), boxShadow: "0 30px 60px rgba(0,0,0,.42)", offset: 0.75, easing: LIFT_EASE }, // task 3127: held up to 75 percent (run 48553381847: at 70 the card was already landing)
    { transform: at(1, 0, 0, 0), boxShadow: "0 8px 28px rgba(0,0,0,.38)" },
  ];
}

export function playLift(card, target, win = window, at = null) {
  const done = () => card.remove();
  const still = win.matchMedia ? win.matchMedia("(prefers-reduced-motion: reduce)").matches : false;
  if (still || !target || typeof card.animate !== "function") { done(); return null; }
  const from = at && at.width > 0 ? at : card.getBoundingClientRect(), to = target.getBoundingClientRect();
  if (!(from.width > 0 && to.width > 0)) { done(); return null; }
  const body = card.ownerDocument && card.ownerDocument.body;
  if (at && body && card.parentNode !== body) body.append(card); // fixed to the screen, not to the drop zone the book may hide
  card.style.position = "fixed"; card.style.left = from.left + "px"; card.style.top = from.top + "px"; card.style.width = from.width + "px"; card.style.height = from.height + "px";
  card.style.transformOrigin = "0 0"; card.style.margin = "0"; card.style.zIndex = "50";
  const was = target.style.visibility; target.style.visibility = "hidden"; // the page appears where the card lands
  const end = () => { target.style.visibility = was || ""; done(); };
  const a = card.animate(liftFrames(from, to), { duration: LIFT_MS, easing: "linear", fill: "forwards" });
  a.onfinish = end; a.oncancel = end;
  return a;
}
