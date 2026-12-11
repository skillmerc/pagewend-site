export const LANDING_STYLES = ["app/app.css", "app/viewer.css"];

export function wireTry(doc = document, load = () => import("./app/tool.js")) {
  const button = doc.getElementById("lp-try"), host = doc.getElementById("lp-tool"), stage = doc.getElementById("try");
  if (!button || !host || !stage) return null;
  async function open() {
    button.disabled = true;
    for (const href of LANDING_STYLES) if (!doc.querySelector(`link[href="${href}"]`)) { const l = doc.createElement("link"); l.rel = "stylesheet"; l.href = href; doc.head.append(l); }
    try {
      const { mountTool } = await load();
      mountTool(host, { isPro: () => false, onNeedPro: () => { doc.getElementById("get-pro")?.scrollIntoView({ block: "start" }); } });
      stage.classList.add("lp-stage--live");
      stage.closest?.(".lp-open")?.classList.add("lp-open--live"); // task 3147: the live book goes under the headline, full width
      button.hidden = true;
      host.querySelector("#pw-try")?.click();
    } catch { button.disabled = false; doc.defaultView?.location.assign("app/"); }
  }
  button.addEventListener("click", open);
  return open;
}

if (typeof document !== "undefined") wireTry();
