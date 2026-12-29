// Small toast notifications, styled to match the site. Messages are inserted as text, never as HTML.
const ACCENTS = {
  success: { bar: "#4f6f5a", icon: "✓" },
  error: { bar: "#b4532a", icon: "!" },
  warning: { bar: "#c98a1b", icon: "!" },
  info: { bar: "#3f4a8a", icon: "i" },
};

let container = null;

function getContainer() {
  if (container && document.body.contains(container)) return container;
  container = document.createElement("div");
  container.setAttribute("role", "status");
  container.setAttribute("aria-live", "polite");
  container.style.cssText =
    "position:fixed;top:84px;right:20px;z-index:9999;display:flex;flex-direction:column;gap:10px;pointer-events:none;";
  document.body.appendChild(container);
  if (!document.getElementById("toast-keyframes")) {
    const style = document.createElement("style");
    style.id = "toast-keyframes";
    style.textContent =
      "@keyframes toastIn{from{transform:translateY(-6px);opacity:0}to{transform:none;opacity:1}}" +
      "@keyframes toastOut{to{transform:translateY(-6px);opacity:0}}";
    document.head.appendChild(style);
  }
  return container;
}

function showToast(message, type = "info", duration = 3200) {
  const { bar, icon } = ACCENTS[type] || ACCENTS.info;
  const el = document.createElement("div");
  el.style.cssText = `display:flex;align-items:flex-start;gap:12px;max-width:360px;padding:14px 18px 14px 14px;
    border-radius:14px;background:#1f1a17;color:#faf7f2;font:500 14px/1.45 Inter,system-ui,sans-serif;
    box-shadow:0 18px 40px -16px rgba(31,26,23,.45);border-left:4px solid ${bar};pointer-events:auto;
    animation:toastIn .25s ease-out;`;
  const badge = document.createElement("span");
  badge.textContent = icon;
  badge.style.cssText = `flex:none;display:grid;place-items:center;width:20px;height:20px;border-radius:999px;
    background:${bar};color:#fff;font-size:12px;font-weight:700;margin-top:1px;`;
  const text = document.createElement("span");
  text.textContent = String(message ?? "");
  el.append(badge, text);
  getContainer().appendChild(el);
  setTimeout(() => {
    el.style.animation = "toastOut .25s ease-in forwards";
    setTimeout(() => el.remove(), 250);
  }, duration);
}

export const toast = {
  success: (message, duration) => showToast(message, "success", duration),
  error: (message, duration) => showToast(message, "error", duration),
  warning: (message, duration) => showToast(message, "warning", duration),
  info: (message, duration) => showToast(message, "info", duration),
};
