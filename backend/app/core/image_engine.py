"""FLUX.2 klein 4B and Real-ESRGAN through the stable-diffusion.cpp command line tool.

One process per image: the model is reloaded each time, but all VRAM is free again afterwards,
so speech-to-text and image generation can share a 4 GB card. Model files (about 5 GB,
all Apache 2.0) download on first use.
"""

import functools
import logging
import os
import re
import subprocess
import time
from collections.abc import Callable, Iterator
from pathlib import Path

from huggingface_hub import hf_hub_download

from app.core import config
from app.core.errors import AppError

log = logging.getLogger(__name__)

STEPS = 4  # the distilled klein model is trained for four steps

CLI = config.SD_DIR / "sd-cli"
UPSCALER = config.SD_DIR / "RealESRGAN_x4plus_anime_6B.pth"

MODELS = {
    "--diffusion-model": (
        "unsloth/FLUX.2-klein-4B-GGUF",
        "a09d5bb51ac4000ccd9643d10e9db3ed14200508",
        "flux-2-klein-4b-Q4_K_M.gguf",
    ),
    "--llm": ("unsloth/Qwen3-4B-GGUF", "22c9fc8a8c7700b76a1789366280a6a5a1ad1120", "Qwen3-4B-Q4_K_M.gguf"),
    "--vae": (
        "black-forest-labs/FLUX.2-klein-4B",
        "e7b7dc27f91deacad38e78976d1f2b499d76a294",
        "vae/diffusion_pytorch_model.safetensors",
    ),
}

# Names the engine uses in its "<name> completed in 3.19 s" log lines.
PHASES = {"encode_s": "encode_prompt", "sample_s": "sample", "decode_s": "vae_decode"}


class EngineError(AppError):
    """Message is shown to the user as is."""

    status_code = 503


def check_installed() -> None:
    if not CLI.is_file():
        raise EngineError("Chưa cài engine tạo ảnh. Hãy khởi động máy chủ bằng ./run.sh (hỗ trợ Linux x86_64).")


def _env() -> dict[str, str]:
    return os.environ | {"LD_LIBRARY_PATH": str(config.SD_DIR)}


@functools.cache
def _device() -> str | None:
    """Laptops also expose the integrated GPU, so ask for the NVIDIA one by name."""
    out = subprocess.run([CLI, "--list-devices"], env=_env(), capture_output=True, text=True).stdout
    for line in out.splitlines():
        name, _, description = line.partition("\t")
        if "NVIDIA" in description:
            return name
    return None  # let the engine choose


def _model_paths() -> list[str]:
    args = []
    for option, (repo, revision, filename) in MODELS.items():
        try:
            args += [option, hf_hub_download(repo, filename, revision=revision)]
        except Exception as exc:
            log.exception("Downloading %s failed", filename)
            raise EngineError("Không tải được model tạo ảnh. Hãy kiểm tra mạng và dung lượng ổ đĩa rồi thử lại.") from exc
    return args


def _read_lines(stream) -> Iterator[str]:
    """Progress bars rewrite one line with \\r, so split on that too."""
    pending = b""
    while chunk := stream.read1(4096):
        *lines, pending = re.split(rb"[\r\n]", pending + chunk)
        for line in lines:
            yield line.decode(errors="replace")
    yield pending.decode(errors="replace")


def _execute(args: list[str], out_path: Path, on_line: Callable[[str], None]) -> float:
    """Runs sd-cli, feeding its output to on_line, and returns how long it took."""
    cmd = [str(CLI), *args, "-o", str(out_path)]
    if device := _device():
        cmd += ["--backend", device]

    tail: list[str] = []
    started = time.perf_counter()
    with subprocess.Popen(cmd, env=_env(), stdout=subprocess.PIPE, stderr=subprocess.STDOUT) as proc:
        for line in _read_lines(proc.stdout):
            tail = [*tail[-39:], line]
            on_line(line)
    elapsed = round(time.perf_counter() - started, 2)

    if proc.returncode != 0 or not out_path.is_file():
        output = "\n".join(tail)
        log.error("sd-cli exited with %s:\n%s", proc.returncode, output)
        if re.search(r"out of (device )?memory|failed to allocate|OutOfDeviceMemory", output, re.IGNORECASE):
            raise EngineError("GPU hết bộ nhớ. Hãy chọn cỡ ảnh nhỏ hơn, bớt ảnh mẫu, hoặc đợi Chép lời chạy xong.")
        raise EngineError("Engine tạo ảnh bị lỗi. Hãy xem log máy chủ rồi thử lại.")
    return elapsed


def generate(
    prompt: str,
    width: int,
    height: int,
    seed: int,
    refs: list[Path],
    out_path: Path,
    on_step: Callable[[int], None],
    inpaint: tuple[Path, Path] | None = None,
) -> dict:
    """Writes a PNG to out_path and returns how long it took, in total and per phase.

    inpaint is (image, mask): only the white part of the mask is redrawn.
    """
    check_installed()
    args = [
        *_model_paths(),
        "-p", prompt, "-W", str(width), "-H", str(height), "-s", str(seed),
        "--cfg-scale", "1.0", "--steps", str(STEPS), "--sampling-method", "euler",
        # 4 GB of VRAM: keep weights in RAM until needed and decode the image in tiles.
        "--offload-to-cpu", "--attn-type", "off,diffusion=flash", "--vae-tiling",
    ]  # fmt: skip
    for ref in refs:
        args += ["-r", str(ref)]
    if inpaint:
        args += ["-i", str(inpaint[0]), "--mask", str(inpaint[1]), "--strength", "1.0"]

    timings: dict[str, float | None] = dict.fromkeys(PHASES)
    sampling = False

    def on_line(line: str) -> None:
        nonlocal sampling
        for key, label in PHASES.items():
            if match := re.search(rf"\b{label} completed in ([\d.]+) s", line):
                timings[key] = float(match[1])
        # Loading and tiling have progress bars too; only the sampling one comes in between.
        sampling = (sampling or "sampling started" in line) and timings["sample_s"] is None
        if sampling:
            if match := re.search(rf"\| (\d+)/{STEPS} - ", line):
                on_step(int(match[1]))

    elapsed = _execute(args, out_path, on_line)
    log.info("Image done in %ss on %s: %s", elapsed, _device(), timings)
    return {"elapsed_s": elapsed, **timings}


def check_upscaler() -> None:
    check_installed()
    if not UPSCALER.is_file():
        raise EngineError("Chưa có model phóng to. Hãy khởi động máy chủ bằng ./run.sh.")


def upscale(source: Path, out_path: Path, on_percent: Callable[[int], None]) -> float:
    """Writes source enlarged four times to out_path and returns how long it took."""
    check_upscaler()

    def on_line(line: str) -> None:
        # One bar, counting the tiles of the image.
        if match := re.search(r"\| (\d+)/(\d+) - [\d.]+(?:it/s|s/it)", line):
            on_percent(100 * int(match[1]) // int(match[2]))

    elapsed = _execute(["-M", "upscale", "--upscale-model", str(UPSCALER), "-i", str(source)], out_path, on_line)
    log.info("Upscale done in %ss", elapsed)
    return elapsed
