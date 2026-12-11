"""Draws a vertical (9:16) reel frame by frame and pipes it to ffmpeg together with the audio.

No FastAPI imports: this module only knows audio, segments and pixels.
"""

import bisect
import math
import subprocess
import tempfile
from collections.abc import Callable
from pathlib import Path

import imageio_ffmpeg
import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

from app.core import config

WIDTH, HEIGHT, FPS = 1080, 1920, 30

BG_TOP, BG_BOTTOM = (13, 29, 35), (6, 13, 17)
ACCENT = (92, 196, 192)
WHITE = (241, 247, 248)
MUTED = (125, 148, 153)
HIGHLIGHT = (255, 216, 77)

MARGIN = 90
TEXT_WIDTH = WIDTH - 2 * MARGIN
WAVE_CENTER_Y, WAVE_MAX_H, WAVE_MIN_H = 1010, 300, 12
BARS, BAR_W, BAR_PITCH = 36, 14, 26
SUBTITLE_CENTER_Y = 1560
MAX_WORDS_PER_CHUNK = 8
ENV_HZ = 60  # waveform envelope resolution


def _font(weight: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(config.ASSETS_DIR / "fonts" / f"BeVietnamPro-{weight}.ttf"), size)


def _wrap(words: list[str], font: ImageFont.FreeTypeFont, width: int) -> list[list[int]]:
    """Greedy line breaking: returns lines as lists of word indexes."""
    space = font.getlength(" ")
    lines: list[list[int]] = [[]]
    used = 0.0
    for i, word in enumerate(words):
        w = font.getlength(word)
        if lines[-1] and used + space + w > width:
            lines.append([])
            used = 0.0
        used += (space if lines[-1] else 0) + w
        lines[-1].append(i)
    return lines


def _envelope(audio: np.ndarray, rate: int) -> np.ndarray:
    """Loudness over time at ENV_HZ, scaled to 0..1."""
    hop = rate // ENV_HZ
    csum = np.concatenate(([0.0], np.cumsum(audio.astype(np.float64) ** 2)))
    starts = np.arange(0, max(len(audio) - 2 * hop, 1), hop)
    env = np.sqrt((csum[np.minimum(starts + 2 * hop, len(audio))] - csum[starts]) / (2 * hop))
    peak = np.percentile(env, 98) or 1.0
    return np.clip(env / peak, 0, 1) ** 0.7


class Reel:
    """Everything needed to draw the frame at time t."""

    def __init__(self, audio: np.ndarray, rate: int, segments: list[dict], title: str) -> None:
        self.duration = len(audio) / rate
        self.frames = math.ceil(self.duration * FPS)
        self.env = _envelope(audio, rate)
        self.multi_voice = len({s["voice"] for s in segments}) > 1
        self.total_segments = len(segments)

        self.f_title, self.f_sub = _font("Bold", 66), _font("Bold", 62)
        self.f_small = _font("Regular", 34)
        self.sub_line_h = 96

        self.bg = self._background()
        self._draw_title(title)
        self._build_timeline(segments)

    def _background(self) -> Image.Image:
        column = np.linspace(BG_TOP, BG_BOTTOM, HEIGHT).astype(np.uint8)
        return Image.fromarray(np.repeat(column[:, None, :], WIDTH, axis=1), "RGB")

    def _draw_title(self, title: str) -> None:
        draw = ImageDraw.Draw(self.bg)
        words = title.split()
        lines = _wrap(words, self.f_title, TEXT_WIDTH)
        y = 230
        for n, idxs in enumerate(lines[:3]):
            text = " ".join(words[i] for i in idxs)
            if n == 2 and len(lines) > 3:
                text = text.rstrip(".,") + "…"
            draw.text((MARGIN, y), text, font=self.f_title, fill=WHITE)
            y += 92
        draw.rounded_rectangle((MARGIN, y + 20, MARGIN + 140, y + 28), radius=4, fill=ACCENT)

    def _build_timeline(self, segments: list[dict]) -> None:
        """Splits each segment into short subtitle chunks and spreads words over its time span by length."""
        self.words: list[dict] = []
        self.chunks: list[dict] = []
        for seg in segments:
            words = seg["text"].split()
            if not words:
                continue
            weights = [len(w) + 1 for w in words]
            span = seg["end_s"] - seg["start_s"]
            cum = 0
            starts = []
            for w in weights:
                starts.append(seg["start_s"] + span * cum / sum(weights))
                cum += w
            ends = starts[1:] + [seg["end_s"]]

            i = 0
            while i < len(words):
                j = min(i + MAX_WORDS_PER_CHUNK, len(words))
                chunk_words = words[i:j]
                lines = _wrap(chunk_words, self.f_sub, TEXT_WIDTH)
                while len(lines) > 3 and j - i > 1:  # keep chunks to at most three lines
                    j -= 1
                    chunk_words = words[i:j]
                    lines = _wrap(chunk_words, self.f_sub, TEXT_WIDTH)
                chunk = {
                    "segment": seg["index"],
                    "voice_name": seg.get("voice_name", ""),
                    "end": seg["end_s"],
                    "layout": self._layout(chunk_words, lines),
                }
                self.chunks.append(chunk)
                for k in range(i, j):
                    self.words.append({"chunk": len(self.chunks) - 1, "pos": k - i, "start": starts[k]})
                i = j
        self.word_starts = [w["start"] for w in self.words]

    def _layout(self, words: list[str], lines: list[list[int]]) -> list[tuple[int, int, str]]:
        """(x, y, word) for every word, each line centered, block centered on SUBTITLE_CENTER_Y."""
        space = self.f_sub.getlength(" ")
        top = SUBTITLE_CENTER_Y - len(lines) * self.sub_line_h // 2
        placed = []
        for row, idxs in enumerate(lines):
            width = sum(self.f_sub.getlength(words[i]) for i in idxs) + space * (len(idxs) - 1)
            x = (WIDTH - width) / 2
            for i in idxs:
                placed.append((int(x), top + row * self.sub_line_h, words[i]))
                x += self.f_sub.getlength(words[i]) + space
        return placed

    def frame(self, t: float) -> Image.Image:
        img = self.bg.copy()
        draw = ImageDraw.Draw(img)
        self._draw_wave(draw, t)
        self._draw_subtitle(draw, t)
        return img

    def _draw_wave(self, draw: ImageDraw.ImageDraw, t: float) -> None:
        # A window of loudness scrolling past a fixed center; the center bar is "now".
        center = int(t * ENV_HZ)
        left = (WIDTH - (BARS * BAR_PITCH - (BAR_PITCH - BAR_W))) // 2
        for b in range(BARS):
            k = center + 2 * (b - BARS // 2)
            level = self.env[k] if 0 <= k < len(self.env) else 0.0
            h = WAVE_MIN_H + level * (WAVE_MAX_H - WAVE_MIN_H)
            x = left + b * BAR_PITCH
            color = ACCENT if b <= BARS // 2 else tuple(int(c * 0.45 + bg * 0.55) for c, bg in zip(ACCENT, BG_TOP))
            draw.rounded_rectangle(
                (x, WAVE_CENTER_Y - h / 2, x + BAR_W, WAVE_CENTER_Y + h / 2), radius=BAR_W // 2, fill=color
            )

    def _draw_subtitle(self, draw: ImageDraw.ImageDraw, t: float) -> None:
        n = bisect.bisect_right(self.word_starts, t) - 1
        if n < 0:
            return
        word = self.words[n]
        chunk = self.chunks[word["chunk"]]
        if t >= chunk["end"] and (n + 1 >= len(self.words) or self.words[n + 1]["chunk"] != word["chunk"]):
            return  # pause after the segment: show nothing
        counter = f"{chunk['segment'] + 1:02d} / {self.total_segments:02d}"
        label = f"{counter}   {chunk['voice_name']}" if self.multi_voice else counter
        draw.text((MARGIN, SUBTITLE_CENTER_Y - 3 * self.sub_line_h // 2 - 70), label, font=self.f_small, fill=ACCENT)
        for pos, (x, y, text) in enumerate(chunk["layout"]):
            draw.text((x, y), text, font=self.f_sub, fill=HIGHLIGHT if pos <= word["pos"] else WHITE)


def render(
    audio_path: Path,
    segments: list[dict],
    title: str,
    out_path: Path,
    on_start: Callable[[int], None],
    on_progress: Callable[[int], None],
) -> float:
    """Writes the mp4 and returns its duration in seconds."""
    audio, rate = sf.read(audio_path, dtype="float32")
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    reel = Reel(audio, rate, segments, title)
    on_start(reel.frames)

    cmd = [
        imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "-",
        "-i", str(audio_path),
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(out_path),
    ]  # fmt: skip
    with tempfile.TemporaryFile() as errors:
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=errors)
        try:
            for f in range(reel.frames):
                proc.stdin.write(reel.frame(f / FPS).tobytes())
                if f % 15 == 0:
                    on_progress(f)
            proc.stdin.close()
        except BrokenPipeError:
            pass  # ffmpeg exited early; its message is below
        finally:
            code = proc.wait()
        if code != 0:
            errors.seek(0)
            raise RuntimeError(errors.read().decode(errors="replace")[-500:])
    return reel.duration
