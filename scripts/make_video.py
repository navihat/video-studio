#!/usr/bin/env python3
"""Builds a video from a direction file (see scripts/examples/meeting.json) through the local API.

  python3 scripts/make_video.py script.json [--project ID] [--preview] [--render]

Needs the server running (./run.sh). Creates the project, voice track and direction; --preview writes one
frame per scene as a contact sheet; --render dumps output/video.mp4. With --project it reuses that project
and keeps its voice track when the lines did not change, so only the direction is redone.
"""
import argparse
import json
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "http://127.0.0.1:8000"


def call(method: str, path: str, body: dict | None = None) -> dict:
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(BASE + path, method=method, data=data, headers={"content-type": "application/json"})
    try:
        with urllib.request.urlopen(request) as response:
            return json.load(response) if response.status != 204 else {}
    except urllib.error.HTTPError as error:
        sys.exit(f"{method} {path} -> {error.code}: {error.read().decode()}")


def wait(path: str) -> dict:
    while True:
        job = call("GET", path)
        if job["status"] == "done":
            return job
        if job["status"] in ("failed", "cancelled"):
            sys.exit(f"{path} lỗi: {job.get('error')}")
        time.sleep(3)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("script")
    parser.add_argument("--project")
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--render", action="store_true")
    args = parser.parse_args()

    script = json.loads(Path(args.script).read_text(encoding="utf-8"))
    ids = [f"s{i + 1}" for i in range(len(script["scenes"]))]
    pid = args.project or call("POST", "/api/projects", {"title": script["title"], "kind": "knowledge"})["id"]
    call("PATCH", f"/api/projects/{pid}", {"title": script["title"]})

    scenes = [{"id": i, "text": s["text"], "prompt": "", "image": None} for i, s in zip(ids, script["scenes"])]
    manifest = call("PUT", f"/api/projects/{pid}/storyboard", {"images": {"system_prompt": "", "size": "576x1024", "seed": None}, "scenes": scenes})
    if not manifest["audio"]:
        lines = [{"voice": script.get("voice", "Thiện Minh"), "text": s["text"]} for s in script["scenes"]]
        job = call("POST", "/api/narrations", {"lines": lines, "pause_s": 0.5})
        audio_id = wait(f"/api/narrations/{job['id']}")["result"]["audio_id"]
        manifest = call("PUT", f"/api/projects/{pid}/narration", {"audio_id": audio_id})

    directions = [{"id": i, **{k: v for k, v in s.items() if k != "text"}} for i, s in zip(ids, script["scenes"])]
    manifest = call("PUT", f"/api/projects/{pid}/direction", {"cast": script["cast"], "scenes": directions})
    print(f"Dự án {pid}: {manifest['audio']['duration_s']}s, {[round(s['end_s'] - s['start_s'], 1) for s in manifest['scenes']]}")

    project_dir = ROOT / "backend/data/projects" / pid
    remotion = ROOT / "remotion"
    if args.preview:
        stills = project_dir / "preview"
        stills.mkdir(exist_ok=True)
        for n, s in enumerate(manifest["scenes"], 1):
            frame = int((s["start_s"] + 0.7 * (s["end_s"] - s["start_s"])) * 30)
            subprocess.run(["npx", "remotion", "still", "src/index.js", "Story", str(stills / f"{n}.png"), f"--frame={frame}",
                            f"--props={project_dir / 'manifest.json'}", f"--public-dir={project_dir}", "--scale=0.3"],
                           cwd=remotion, check=True, capture_output=True)
        from PIL import Image  # only needed for the contact sheet

        images = [Image.open(stills / f"{n}.png") for n in range(1, len(manifest["scenes"]) + 1)]
        w, h = images[0].size
        per_row = 7
        sheet = Image.new("RGB", (w * per_row, h * -(-len(images) // per_row)), "white")
        for i, image in enumerate(images):
            sheet.paste(image, (i % per_row * w, i // per_row * h))
        sheet.save(stills / "contact.png")
        print(f"Xem trước: {stills / 'contact.png'}")
    if args.render:
        subprocess.run(["node", "render.mjs", pid], cwd=remotion, check=True)
        print(f"Video: {project_dir / 'output/video.mp4'}")


if __name__ == "__main__":
    main()
