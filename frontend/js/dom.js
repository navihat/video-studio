const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

// Always run user-provided text (voice names...) through this before putting it in innerHTML.
export function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

export function formatSeconds(value) {
  return value.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + " giây";
}
