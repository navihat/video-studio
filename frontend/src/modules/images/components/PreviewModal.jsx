import { DownloadOutlined, LeftOutlined, RightOutlined, UndoOutlined } from "@ant-design/icons";
import { Alert, Button, Flex, Input, Modal, Progress, Typography } from "antd";
import { useRef, useState } from "react";

import { isPending, MAX_EDIT_SIDE, MAX_PROMPT_CHARS } from "../storyboard.js";
import MaskPainter from "./MaskPainter.jsx";

// Painting to draw something new is hidden for now; erasing is the offered edit. Its API is kept.
const SHOW_REPAINT = false;

/** One scene's image at full size, with erasing and upscaling. */
function Viewer({ scene, number, onUpscale, onErase, onInpaint, onUndo }) {
  const [mode, setMode] = useState(null); // null, "erase" or "repaint"
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const painter = useRef(null);
  const { image, job } = scene;
  const pending = isPending(job);
  const enlarged = Math.max(image.width, image.height) > MAX_EDIT_SIDE;

  async function run(action) {
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function erase() {
    const mask = await painter.current.toMask();
    if (!mask) return setError("Hãy tô lên vật cần xóa.");
    run(() => onErase(scene, mask));
  }

  async function repaint(event) {
    event.preventDefault();
    const prompt = new FormData(event.currentTarget).get("prompt");
    const mask = await painter.current.toMask();
    if (!mask) return setError("Hãy tô lên vùng cần sửa.");
    if (!prompt.trim()) return setError("Hãy mô tả thứ cần vẽ vào vùng đã tô.");
    run(() => onInpaint(scene, prompt, mask));
  }

  return (
    <Flex vertical gap="middle">
      {mode && !pending ? (
        <MaskPainter ref={painter} image={image} />
      ) : (
        <img src={image.url} alt={`Ảnh cảnh ${number}`} style={{ alignSelf: "center", maxWidth: "100%", maxHeight: "65vh" }} />
      )}

      {pending && (
        <div>
          <Progress percent={Math.round((job.done / job.total) * 100)} status="active" />
          <Typography.Text type="secondary">
            {job.status === "queued" ? "Đang chờ tới lượt." : "Đang xử lý. Bạn có thể đóng cửa sổ này."}
          </Typography.Text>
        </div>
      )}
      {(error || job?.status === "failed") && <Alert type="error" showIcon message={error || job.error} />}

      {mode === "erase" && (
        <Flex vertical gap="small" align="start">
          <Typography.Text type="secondary">
            Tô trùm kín vật, cả viền và bóng của nó. Phần không tô được giữ nguyên. Chưa sạch thì hoàn tác rồi thử lại.
          </Typography.Text>
          <Button type="primary" onClick={erase} loading={busy || pending}>
            Xóa vùng đã tô
          </Button>
        </Flex>
      )}

      {mode === "repaint" && (
        <form onSubmit={repaint}>
          <label htmlFor="inpaint-prompt">Vẽ gì vào vùng đã tô?</label>
          <Flex vertical gap="small" align="start">
            <Input.TextArea
              id="inpaint-prompt"
              name="prompt"
              maxLength={MAX_PROMPT_CHARS}
              autoSize={{ minRows: 2, maxRows: 5 }}
              placeholder="a small brown puppy sitting on the grass"
            />
            <Typography.Text type="secondary">
              Muốn xóa một vật, hãy mô tả nền nên có ở đó. Phần không tô được giữ nguyên.
            </Typography.Text>
            <Button type="primary" htmlType="submit" loading={busy || pending}>
              Vẽ lại vùng đã tô
            </Button>
          </Flex>
        </form>
      )}

      <Flex wrap gap="small">
        <Button onClick={() => setMode(mode === "erase" ? null : "erase")} disabled={enlarged}>
          {mode === "erase" ? "Thôi xóa" : "Xóa vật"}
        </Button>
        {SHOW_REPAINT && (
          <Button onClick={() => setMode(mode === "repaint" ? null : "repaint")} disabled={enlarged}>
            {mode === "repaint" ? "Thôi sửa" : "Sửa một vùng"}
          </Button>
        )}
        <Button onClick={() => run(() => onUpscale(scene))} disabled={enlarged || pending || Boolean(mode)} loading={busy && !mode}>
          Phóng to 4×
        </Button>
        {scene.history?.length > 0 && (
          <Button icon={<UndoOutlined />} onClick={() => onUndo(scene.id)} disabled={pending}>
            Hoàn tác
          </Button>
        )}
        <Button icon={<DownloadOutlined />} href={image.url} download={`canh-${String(number).padStart(2, "0")}.png`}>
          Tải ảnh
        </Button>
        <Button type="link" href={image.url} target="_blank">
          Mở cỡ thật
        </Button>
      </Flex>
      <Typography.Text type="secondary">
        {image.width}×{image.height}
        {enlarged && ". Ảnh đã phóng to, muốn xóa vật thì hoàn tác về bản nhỏ trước."}
      </Typography.Text>
    </Flex>
  );
}

export default function PreviewModal({ scenes, openId, onOpen, onUpscale, onErase, onInpaint, onUndo }) {
  const drawn = scenes.filter((s) => s.image);
  const index = drawn.findIndex((s) => s.id === openId);
  const scene = drawn[index];
  const number = scenes.indexOf(scene) + 1;

  return (
    <Modal
      open={Boolean(scene)}
      onCancel={() => onOpen(null)}
      footer={null}
      width={820}
      centered
      destroyOnHidden
      title={
        <Flex gap="small" align="center">
          <Button
            type="text"
            icon={<LeftOutlined />}
            aria-label="Cảnh trước"
            disabled={index <= 0}
            onClick={() => onOpen(drawn[index - 1].id)}
          />
          Cảnh {number}
          <Button
            type="text"
            icon={<RightOutlined />}
            aria-label="Cảnh sau"
            disabled={index >= drawn.length - 1}
            onClick={() => onOpen(drawn[index + 1].id)}
          />
        </Flex>
      }
    >
      {/* Keyed by image: a new result starts with a clean paint layer. */}
      {scene && (
        <Viewer
          key={`${scene.id}:${scene.image.url}`}
          scene={scene}
          number={number}
          onUpscale={onUpscale}
          onErase={onErase}
          onInpaint={onInpaint}
          onUndo={onUndo}
        />
      )}
    </Modal>
  );
}
