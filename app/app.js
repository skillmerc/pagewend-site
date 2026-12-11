import { browserLicence } from "./licence.js";
import { useLicence, isPro, paintStrip, saleOpen } from "./gate.js";
import { mountTool } from "./tool.js";
import { renderLicence, useAccount, endedNotice } from "./licence-view.js";
import { browserAccount } from "./account.js";
import { t } from "./strings.js";
import config from "./config.js";
import { createCounter } from "./count.js";

const counter = createCounter(config, "app"); // app opened, and each finished export (src/app/count.js)
counter.view();
const licence = browserLicence();
useLicence(licence);
const account = config.accounts === true ? browserAccount(licence) : null;
useAccount(account);
const $ = (id) => document.getElementById(id);
const toolBox = $("tool"), proBox = $("pro"), pill = $("plan-pill");

function paintPlan() {
  const st = licence.status();
  pill.textContent = st.label;
  pill.className = `sk-pill sk-pill--${st.pro ? "pro" : "free"}`; pill.dataset.painted = "1";
  paintStrip($("strip"), st.pro); // no price in the header for Pro buyers
  if (account) { const who = account.status(); const b = $("open-signin"); b.hidden = false; b.textContent = t(who ? "acct.openSigned" : "acct.open"); }
}
function showPro(message = null, focusId = null) {
  $("ended-notice")?.remove();
  toolBox.hidden = true; proBox.hidden = false;
  renderLicence(proBox, licence, { onChange: paintPlan, onBack: showTool, message: message && { kind: "info", ...message }, focusId });
}
const showSignIn = () => showPro(null, account?.status() ? "acct-signout" : "acct-email");
function showTool() { proBox.hidden = true; toolBox.hidden = false; $("tool-input")?.focus(); }

paintPlan(); // task 3203: the stored plan first, before the tool is drawn, so a Pro browser does not read Free meanwhile
$("open-pro").addEventListener("click", () => showPro());
if (account) $("open-signin").addEventListener("click", showSignIn);
$("open-pro").textContent = t(saleOpen() ? "licView.open" : "licView.openSoon"); // task 3147: "About Pro" while the sale is off
mountTool(toolBox, { isPro, onNeedPro: (m) => showPro(m), onFinish: () => { counter.finish(); import("./review-ask.js").then((m) => m.offerReview(toolBox, config), () => {}); } });
if (account && location.hash === "#signin") showSignIn(); // the redeem page's "Open and sign in" link
function showEnded() { const n = endedNotice(licence, { onOpen: () => showPro() }); if (!n) return; const parts = [...n.childNodes]; n.replaceChildren(); toolBox.before(n); setTimeout(() => n.append(...parts), 100); }
const afterCheck = () => { paintPlan(); showEnded(); };
licence.validate().then(afterCheck, afterCheck); // at most once a day; network trouble never turns Pro off
