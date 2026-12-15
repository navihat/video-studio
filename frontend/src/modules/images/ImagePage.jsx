import { PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Collapse, Flex, Popconfirm, Skeleton, Typography, theme } from "antd";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { formatSeconds } from "../../shared/format.js";
import NeedProject from "../../shared/components/NeedProject.jsx";
import PageHeader from "../../shared/components/PageHeader.jsx";
import { useAsync } from "../../shared/hooks/useAsync.js";
import { getProject, saveStoryboard } from "../projects/api.js";
import { cancelImage, createImage, createErasure, createImageBatch, createInpaint, createUpscale } from "./api.js";
import PreviewModal from "./components/PreviewModal.jsx";
import SceneCard from "./components/SceneCard.jsx";
import ScriptCard from "./components/ScriptCard.jsx";
import SettingsCard, { MAX_REFS } from "./components/SettingsCard.jsx";
import { fromProject, isPending, MAX_PROMPT_CHARS, MAX_SCENES, newScene, toProjectBody, undo, withJob } from "./storyboard.js";

const SAVE_DELAY_MS = 800;

export default function ImagePage() {
  const [params] = useSearchParams();
  const projectId = params.get("project");
  return projectId ? <ProjectStoryboard key={projectId} projectId={projectId} /> : <NeedProject />;
}

function ProjectStoryboard({ projectId }) {
  const load = useCallback(() => getProject(projectId), [projectId]);
  const { data: project, error, loading } = useAsync(load);
  if (loading) return <Skeleton active />;
  if (error) {
    return (
      <Flex vertical gap="middle" align="start">
        <Alert type="error" showIcon message={error} />
        <Link to="/projects">Chọn dự án khác</Link>
      </Flex>
    );
  }
  return <Storyboard project={project} />;
}

function Storyboard({ project }) {
  const [initial] = useState(() => fromProject(project));
  const [scenes, setScenes] = useState(initial.scenes);
  const [error, setError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const { token } = theme.useToken();
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState(null);
  const form = useRef(null);

  const promptOf = (data, scene) => data.get(`prompt:${scene.id}`) ?? scene.prompt;
  const textOf = (data, scene) => data.get(`text:${scene.id}`) ?? scene.text;

  // Inputs are uncontrolled, so their values are read from the form whenever something changes.
  // The server gets them a moment after the last change; saves go one after another.
  const pending = useRef(null); // { timer, body } while a save is waiting
  const queue = useRef(Promise.resolve());

  function flush() {
    if (!pending.current) return;
    const { timer, body } = pending.current;
    clearTimeout(timer);
    pending.current = null;
    queue.current = queue.current
      .then(() => saveStoryboard(project.id, body))
      .then(
        () => setSaveError(null),
        (err) => setSaveError(err.message),
      );
  }

  function save() {
    const data = new FormData(form.current);
    const body = toProjectBody({
      systemPrompt: data.get("system_prompt"),
      size: data.get("size"),
      seed: data.get("seed"),
      scenes: scenes.map((scene) => ({ ...scene, prompt: promptOf(data, scene), text: textOf(data, scene) })),
    });
    clearTimeout(pending.current?.timer);
    pending.current = { body, timer: setTimeout(flush, SAVE_DELAY_MS) };
  }

  // The first run only reflects what the server already has. Leaving the page saves what is waiting.
  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current) save();
    mounted.current = true;
  }, [scenes]);
  useEffect(() => flush, []);

  const setJob = useCallback((id, job) => {
    setScenes((list) => list.map((s) => (s.id === id ? withJob(s, job) : s)));
  }, []);

  async function generate(targets) {
    const data = new FormData(form.current);
    const filled = targets.filter((s) => promptOf(data, s).trim());
    const refs = data.getAll("refs").filter((f) => f.size);
    if (!filled.length) return setError("Hãy nhập mô tả cho cảnh cần tạo.");
    if (refs.length > MAX_REFS) return setError(`Chỉ chọn tối đa ${MAX_REFS} ảnh mẫu.`);

    const body = new FormData();
    body.set("system_prompt", data.get("system_prompt"));
    body.set("size", data.get("size"));
    if (data.get("seed")) body.set("seed", data.get("seed"));
    refs.forEach((file) => body.append("refs", file));
    const single = filled.length === 1;
    filled.forEach((s) => body.append(single ? "prompt" : "prompts", promptOf(data, s)));

    setError(null);
    setBusy(true);
    try {
      const jobs = single ? [await createImage(body)] : await createImageBatch(body);
      filled.forEach((s, i) => setJob(s.id, jobs[i]));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function upscale(scene) {
    const body = new FormData();
    body.set("source", scene.image.url);
    setJob(scene.id, await createUpscale(body));
  }

  async function erase(scene, mask) {
    const body = new FormData();
    body.set("source", scene.image.url);
    body.set("mask", mask, "mask.png");
    setJob(scene.id, await createErasure(body));
  }

  // No seed: repainting again should give a different result.
  async function inpaint(scene, prompt, mask) {
    const body = new FormData();
    body.set("source", scene.image.url);
    body.set("prompt", prompt);
    body.set("system_prompt", new FormData(form.current).get("system_prompt"));
    body.set("mask", mask, "mask.png");
    setJob(scene.id, await createInpaint(body));
  }

  const restore = (id) => setScenes((list) => list.map((s) => (s.id === id ? undo(s) : s)));

  // Only waiting images can be cancelled; the one being drawn finishes.
  async function cancelWaiting(targets) {
    await Promise.all(
      targets
        .filter((s) => s.job?.status === "queued")
        .map(async (s) => {
          try {
            await cancelImage(s.job.id);
            setJob(s.id, { ...s.job, status: "cancelled" });
          } catch {
            // It started in the meantime; polling shows its real state.
          }
        }),
    );
  }

  function split() {
    const lines = new FormData(form.current)
      .get("script")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (!lines.length) return setError("Kịch bản đang trống. Hãy nhập mỗi cảnh trên một dòng.");
    if (lines.some((line) => line.length > MAX_PROMPT_CHARS))
      return setError(`Có dòng dài hơn ${MAX_PROMPT_CHARS} ký tự. Hãy chia thành nhiều cảnh.`);
    if (scenes.length + lines.length > MAX_SCENES)
      return setError(`Tối đa ${MAX_SCENES} cảnh. Hãy xóa bớt cảnh hoặc rút ngắn kịch bản.`);
    setError(null);
    setScenes([...scenes, ...lines.map((line) => newScene(line, line))]);
  }

  function remove(scene) {
    cancelWaiting([scene]);
    setScenes((list) => list.filter((s) => s.id !== scene.id));
  }

  function clear() {
    cancelWaiting(scenes);
    setScenes([]);
  }

  const working = scenes.some((s) => isPending(s.job));
  const waiting = scenes.some((s) => s.job?.status === "queued");
  const drawn = scenes.filter((s) => s.image);
  const totalSeconds = drawn.reduce((sum, s) => sum + s.image.elapsed_s, 0);

  return (
    <Flex vertical gap="middle">
      <PageHeader
        project={project}
        title="Cảnh và ảnh"
        description="Mỗi cảnh có một lời đọc và một ảnh. Máy vẽ lần lượt từng ảnh; mọi thay đổi tự lưu vào dự án."
      />

      {saveError && <Alert type="error" showIcon message="Chưa lưu được dự án" description={`${saveError} Hãy giữ trang này mở rồi sửa lại một ký tự để lưu lần nữa.`} />}

      <form ref={form} onSubmit={(e) => e.preventDefault()} onInput={save} onChange={save}>
        <Flex vertical gap="middle">
          {/* forceRender keeps the fields in the form while a section is folded. */}
          <Collapse
            defaultActiveKey={scenes.length ? [] : ["settings"]}
            style={{ background: token.colorBgContainer }}
            items={[
              {
                key: "settings",
                forceRender: true,
                label: "Phong cách chung, ảnh mẫu, cỡ ảnh",
                children: <SettingsCard defaults={initial} />,
              },
              {
                key: "script",
                forceRender: true,
                label: "Thêm nhiều cảnh cùng lúc từ kịch bản",
                children: <ScriptCard onSplit={split} />,
              },
            ]}
          />

          {/* Stays in view while the list scrolls. */}
          <Flex
            wrap
            gap="small"
            justify="space-between"
            align="center"
            style={{ position: "sticky", top: 0, zIndex: 5, padding: "12px 0", background: token.colorBgLayout }}
          >
            <div>
              <Typography.Text strong style={{ fontSize: 16 }}>
                {scenes.length} cảnh
              </Typography.Text>
              <Typography.Text type="secondary" style={{ marginLeft: 12 }}>
                {drawn.length} có ảnh{drawn.length > 0 && `, tạo trong ${formatSeconds(totalSeconds)}`}
              </Typography.Text>
            </div>
            <Flex wrap gap="small">
              {waiting && (
                <Button danger onClick={() => cancelWaiting(scenes)}>
                  Hủy các ảnh đang chờ
                </Button>
              )}
              <Popconfirm title="Xóa mọi cảnh trong danh sách?" okText="Xóa" cancelText="Giữ lại" onConfirm={clear}>
                <Button type="text" disabled={!scenes.length}>
                  Xóa tất cả
                </Button>
              </Popconfirm>
              <Button onClick={() => generate(scenes.filter((s) => !s.image))} disabled={busy || working || drawn.length === scenes.length}>
                Tạo ảnh còn thiếu
              </Button>
              <Button type="primary" onClick={() => generate(scenes)} loading={busy} disabled={working || !scenes.length}>
                Tạo tất cả ảnh
              </Button>
            </Flex>
          </Flex>

          {error && <Alert type="error" showIcon message={error} />}

          <Flex vertical gap="small">
            {scenes.map((scene, i) => (
              <SceneCard
                key={scene.id}
                scene={scene}
                number={i + 1}
                busy={busy}
                onJob={setJob}
                onGenerate={generate}
                onRemove={remove}
                onOpen={setOpenId}
              />
            ))}
          </Flex>

          <Button
            type="dashed"
            icon={<PlusOutlined />}
            onClick={() => setScenes([...scenes, newScene()])}
            disabled={scenes.length >= MAX_SCENES}
          >
            Thêm cảnh
          </Button>
        </Flex>
      </form>

      <PreviewModal
        scenes={scenes}
        openId={openId}
        onOpen={setOpenId}
        onUpscale={upscale}
        onErase={erase}
        onInpaint={inpaint}
        onUndo={restore}
      />
    </Flex>
  );
}
