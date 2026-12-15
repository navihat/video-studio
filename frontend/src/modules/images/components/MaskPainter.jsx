import { Button, Flex, Slider, theme } from "antd";
import { useImperativeHandle, useRef } from "react";

/** The image with a paint layer on top. ref.current.toMask() gives a black PNG, white where painted. */
export default function MaskPainter({ image, ref }) {
  const { token } = theme.useToken();
  const canvas = useRef(null);
  const brush = useRef(8); // percent of the image's longer side
  const last = useRef(null);
  const painted = useRef(false);

  function point(event) {
    const box = canvas.current.getBoundingClientRect();
    return [((event.clientX - box.left) * image.width) / box.width, ((event.clientY - box.top) * image.height) / box.height];
  }

  function paint(event) {
    if (!last.current) return;
    const next = point(event);
    const context = canvas.current.getContext("2d");
    context.strokeStyle = token.colorError;
    context.lineWidth = (brush.current / 100) * Math.max(image.width, image.height);
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(...last.current);
    context.lineTo(...next);
    context.stroke();
    last.current = next;
    painted.current = true;
  }

  function start(event) {
    event.currentTarget.setPointerCapture(event.pointerId);
    last.current = point(event);
    paint(event);
  }

  function clear() {
    canvas.current.getContext("2d").clearRect(0, 0, image.width, image.height);
    painted.current = false;
  }

  useImperativeHandle(ref, () => ({
    toMask() {
      if (!painted.current) return null;
      const mask = document.createElement("canvas");
      mask.width = image.width;
      mask.height = image.height;
      const context = mask.getContext("2d");
      context.drawImage(canvas.current, 0, 0);
      // Recolor the strokes white, then put black behind them.
      context.globalCompositeOperation = "source-in";
      context.fillStyle = "white";
      context.fillRect(0, 0, mask.width, mask.height);
      context.globalCompositeOperation = "destination-over";
      context.fillStyle = "black";
      context.fillRect(0, 0, mask.width, mask.height);
      return new Promise((resolve) => mask.toBlob(resolve, "image/png"));
    },
  }));

  return (
    <Flex vertical gap="small" align="center">
      <div style={{ position: "relative", maxWidth: "100%" }}>
        <img src={image.url} alt="Ảnh đang sửa" style={{ display: "block", maxWidth: "100%", maxHeight: "55vh" }} />
        <canvas
          ref={canvas}
          width={image.width}
          height={image.height}
          aria-label="Kéo chuột để tô lên vật cần xóa"
          onPointerDown={start}
          onPointerMove={paint}
          onPointerUp={() => (last.current = null)}
          onPointerCancel={() => (last.current = null)}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.5, cursor: "crosshair", touchAction: "none" }}
        />
      </div>
      <Flex gap="middle" align="center" style={{ width: "100%", maxWidth: 420 }}>
        <span>Cỡ cọ</span>
        <Slider
          min={2}
          max={25}
          defaultValue={brush.current}
          onChange={(value) => (brush.current = value)}
          tooltip={{ open: false }}
          style={{ flex: 1 }}
        />
        <Button onClick={clear}>Bỏ tô</Button>
      </Flex>
    </Flex>
  );
}
