import { api } from "../api.js";
import { esc, formatSeconds } from "../dom.js";

const VOICE_KEY = "tts.voice";
const MAX_CHARS = 5000;
const CHARS_PER_SECOND = 14; // rough speaking rate, only used for the wait estimate
const SAMPLE_TEXT =
  "Chào mừng bạn quay trở lại kênh. Hôm nay chúng ta sẽ cùng khám phá năm điều thú vị về vũ trụ mà ít người biết đến. " +
  "Hãy nhớ đăng ký kênh để không bỏ lỡ video mới nhé!";

function voiceOptions(voices, selected) {
  const option = (v) =>
    `<option value="${esc(v.id)}" data-details="${esc(v.details ?? "")}"${v.id === selected ? " selected" : ""}>${esc(v.name)}</option>`;
  const custom = voices.custom.length
    ? `<optgroup label="Giọng của tôi">${voices.custom.map(option).join("")}</optgroup>`
    : "";
  return `${custom}<optgroup label="Giọng có sẵn">${voices.preset.map(option).join("")}</optgroup>`;
}

export async function render(root) {
  root.innerHTML = `<section class="page"><p class="empty">Đang tải danh sách giọng…</p></section>`;

  let voices;
  try {
    voices = await api.listVoices();
  } catch (err) {
    root.innerHTML = `<section class="page"><p class="alert alert-error">${esc(err.message)}</p></section>`;
    return;
  }

  const all = [...voices.custom, ...voices.preset];
  const saved = localStorage.getItem(VOICE_KEY);
  const selected = all.some((v) => v.id === saved) ? saved : (voices.custom[0] ?? voices.preset[0]).id;

  root.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1>Tạo giọng đọc</h1>
        <p class="lede">Dán lời thoại, chọn giọng, nhận file audio WAV 48 kHz để ghép vào video.</p>
      </header>

      <form class="panel" id="tts-form">
        <div class="field">
          <div class="field-row">
            <label for="tts-text">Lời thoại</label>
            <span class="counter" id="tts-counter"></span>
          </div>
          <textarea id="tts-text" maxlength="${MAX_CHARS}" placeholder="Nhập nội dung cần đọc…">${esc(SAMPLE_TEXT)}</textarea>
        </div>

        <div class="field">
          <label for="tts-voice">Giọng đọc</label>
          <select id="tts-voice">${voiceOptions(voices, selected)}</select>
          <div class="chips" id="tts-chips"></div>
          ${voices.custom.length ? "" : `<p class="hint">Muốn dùng giọng của chính bạn? <a href="#/voices">Nhân bản giọng</a></p>`}
        </div>

        <p class="alert alert-error" id="tts-error" role="alert" hidden></p>

        <div class="actions">
          <button class="btn btn-primary" type="submit" id="tts-submit">Tạo giọng đọc</button>
          <span class="hint" id="tts-hint"></span>
        </div>
      </form>

      <div class="panel result" id="tts-result" hidden></div>
    </section>`;

  const form = root.querySelector("#tts-form");
  const text = root.querySelector("#tts-text");
  const voice = root.querySelector("#tts-voice");
  const counter = root.querySelector("#tts-counter");
  const chips = root.querySelector("#tts-chips");
  const error = root.querySelector("#tts-error");
  const submit = root.querySelector("#tts-submit");
  const hint = root.querySelector("#tts-hint");
  const result = root.querySelector("#tts-result");

  function updateCounter() {
    counter.textContent = `${text.value.length.toLocaleString("vi-VN")} / ${MAX_CHARS.toLocaleString("vi-VN")}`;
    const seconds = Math.max(1, Math.round(text.value.trim().length / CHARS_PER_SECOND));
    hint.textContent = text.value.trim() ? `Ước tính mất khoảng ${seconds} giây` : "";
  }

  function updateChips() {
    const details = voice.selectedOptions[0]?.dataset.details ?? "";
    chips.innerHTML = details
      .split(" · ")
      .filter(Boolean)
      .map((part) => `<span class="chip">${esc(part)}</span>`)
      .join("");
    localStorage.setItem(VOICE_KEY, voice.value);
  }

  function showError(message) {
    error.textContent = message;
    error.hidden = false;
  }

  text.addEventListener("input", updateCounter);
  voice.addEventListener("change", updateChips);
  updateCounter();
  updateChips();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    error.hidden = true;
    if (!text.value.trim()) {
      showError("Hãy nhập nội dung cần đọc.");
      return;
    }
    submit.disabled = true;
    submit.innerHTML = `<span class="spinner" aria-hidden="true"></span>Đang tạo…`;
    try {
      const out = await api.synthesize({ text: text.value, voice: voice.value });
      const voiceName = voice.selectedOptions[0].textContent;
      result.hidden = false;
      result.innerHTML = `
        <h2>Kết quả</h2>
        <audio controls src="${esc(out.url)}"></audio>
        <div class="meta">
          <span>Giọng <strong>${esc(voiceName)}</strong></span>
          <span>Dài <strong>${formatSeconds(out.duration_s)}</strong></span>
          <span>Tạo trong <strong>${formatSeconds(out.elapsed_s)}</strong></span>
        </div>
        <div class="actions"><a class="btn btn-sm" href="${esc(out.url)}" download="giong-doc.wav">Tải file WAV</a></div>`;
    } catch (err) {
      showError(err.message);
    } finally {
      submit.disabled = false;
      submit.textContent = "Tạo giọng đọc";
    }
  });
}
