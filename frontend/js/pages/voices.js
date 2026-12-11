import { api } from "../api.js";
import { esc } from "../dom.js";

const VOICE_KEY = "tts.voice"; // shared with the tts page: "use this voice" preselects it there

function voiceRows(custom) {
  if (!custom.length) {
    return `<p class="empty">Bạn chưa nhân bản giọng nào. Tải một file ghi âm lên ở phía trên để bắt đầu.</p>`;
  }
  return `<ul class="voice-list">${custom
    .map(
      (v) => `
      <li class="voice-row">
        <div class="voice-info">
          <span class="voice-name">${esc(v.name)}</span>
          <span class="voice-date">Tạo ngày ${new Date(v.created_at).toLocaleDateString("vi-VN")}</span>
        </div>
        <button class="btn btn-sm" type="button" data-use="${esc(v.id)}">Dùng giọng này</button>
        <button class="btn btn-sm btn-danger" type="button" data-delete="${esc(v.id)}" data-name="${esc(v.name)}">Xóa</button>
      </li>`,
    )
    .join("")}</ul>`;
}

export async function render(root) {
  root.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1>Giọng của tôi</h1>
        <p class="lede">Nhân bản giọng nói từ một đoạn ghi âm ngắn, rồi dùng nó như bất kỳ giọng nào khác.</p>
      </header>

      <form class="panel" id="clone-form">
        <h2>Nhân bản giọng mới</h2>
        <div class="field">
          <label for="clone-name">Tên giọng</label>
          <input type="text" id="clone-name" maxlength="60" required placeholder="Ví dụ: Giọng kể chuyện của tôi">
        </div>
        <div class="field">
          <label for="clone-file">File ghi âm</label>
          <input type="file" id="clone-file" accept="audio/*,.wav,.flac,.ogg,.mp3" required>
          <ul class="tips">
            <li>Dài 3–8 giây; hệ thống chỉ dùng tối đa 8 giây đầu.</li>
            <li>Thu ở nơi yên tĩnh, micro cách miệng 15–20 cm, không có nhạc nền.</li>
            <li>Đọc một câu tiếng Việt tự nhiên, đúng phong cách bạn muốn dùng cho video.</li>
          </ul>
        </div>
        <label class="check">
          <input type="checkbox" id="clone-consent" required>
          <span>Đây là giọng của tôi, hoặc tôi đã được chủ giọng đồng ý cho tạo giọng AI từ ghi âm này.</span>
        </label>
        <p class="alert alert-error" id="clone-error" role="alert" hidden></p>
        <div class="actions">
          <button class="btn btn-primary" type="submit" id="clone-submit">Nhân bản giọng</button>
        </div>
      </form>

      <div class="panel">
        <h2>Giọng đã nhân bản</h2>
        <p class="alert alert-ok" id="list-ok" role="status" hidden></p>
        <div id="voice-list"><p class="empty">Đang tải…</p></div>
      </div>
    </section>`;

  const form = root.querySelector("#clone-form");
  const nameInput = root.querySelector("#clone-name");
  const fileInput = root.querySelector("#clone-file");
  const consent = root.querySelector("#clone-consent");
  const error = root.querySelector("#clone-error");
  const submit = root.querySelector("#clone-submit");
  const ok = root.querySelector("#list-ok");
  const list = root.querySelector("#voice-list");

  async function refresh() {
    try {
      const voices = await api.listVoices();
      list.innerHTML = voiceRows(voices.custom);
    } catch (err) {
      list.innerHTML = `<p class="alert alert-error">${esc(err.message)}</p>`;
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    error.hidden = true;
    ok.hidden = true;
    const body = new FormData();
    body.append("name", nameInput.value.trim());
    body.append("consent", consent.checked);
    body.append("file", fileInput.files[0]);
    submit.disabled = true;
    submit.innerHTML = `<span class="spinner" aria-hidden="true"></span>Đang nhân bản…`;
    try {
      const voice = await api.cloneVoice(body);
      form.reset();
      ok.textContent = `Đã tạo giọng "${voice.name}". Bạn có thể dùng ngay.`;
      ok.hidden = false;
      await refresh();
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    } finally {
      submit.disabled = false;
      submit.textContent = "Nhân bản giọng";
    }
  });

  list.addEventListener("click", async (event) => {
    const useId = event.target.closest("[data-use]")?.dataset.use;
    if (useId) {
      localStorage.setItem(VOICE_KEY, useId);
      location.hash = "#/tts";
      return;
    }
    const del = event.target.closest("[data-delete]");
    if (!del || !confirm(`Xóa giọng "${del.dataset.name}"? Không thể khôi phục.`)) return;
    ok.hidden = true;
    try {
      await api.deleteVoice(del.dataset.delete);
      await refresh();
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  });

  await refresh();
}
