import { api } from "./api.js";
import * as tts from "./pages/tts.js";
import * as voices from "./pages/voices.js";

// Each feature is one page module exporting render(root). Add new features here and in index.html's nav.
const routes = { tts, voices };
const view = document.getElementById("view");

async function navigate() {
  const name = location.hash.replace("#/", "");
  const route = name in routes ? name : "tts";
  for (const link of document.querySelectorAll("[data-route]")) {
    if (link.dataset.route === route) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  view.replaceChildren();
  await routes[route].render(view);
}

function setStatus(state, text) {
  document.getElementById("status").dataset.state = state;
  document.getElementById("status-text").textContent = text;
}

async function checkStatus() {
  try {
    const health = await api.health();
    if (health.model_loaded) setStatus("ok", "Model sẵn sàng");
    else setStatus("wait", "Đang nạp model…");
  } catch {
    setStatus("bad", "Mất kết nối máy chủ");
  }
}

window.addEventListener("hashchange", navigate);
navigate();
checkStatus();
setInterval(checkStatus, 10000);
