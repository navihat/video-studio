// One function per backend endpoint. Pages never call fetch() directly.

async function request(path, options) {
  let res;
  try {
    res = await fetch(path, options);
  } catch {
    throw new Error("Không kết nối được máy chủ. Hãy kiểm tra backend đang chạy.");
  }
  if (!res.ok) {
    let message = `Lỗi ${res.status}`;
    try {
      const body = await res.json();
      if (typeof body.detail === "string") message = body.detail;
      else if (Array.isArray(body.detail) && body.detail[0]?.msg) message = body.detail[0].msg;
    } catch {
      // Response had no JSON body; keep the generic message.
    }
    throw new Error(message);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  health: () => request("/api/health"),
  listVoices: () => request("/api/voices"),
  synthesize: ({ text, voice }) =>
    request("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice }),
    }),
  cloneVoice: (formData) => request("/api/voices/clone", { method: "POST", body: formData }),
  deleteVoice: (id) => request(`/api/voices/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
