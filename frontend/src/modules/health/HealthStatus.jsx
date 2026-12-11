import { Badge } from "antd";
import { useEffect, useState } from "react";

import { health } from "./api.js";

const POLL_MS = 10_000;
const LABELS = {
  ready: { status: "success", text: "Sẵn sàng" },
  loading: { status: "warning", text: "Đang nạp model…" },
  down: { status: "error", text: "Mất kết nối" },
};

export default function HealthStatus() {
  const [state, setState] = useState("loading");

  useEffect(() => {
    let alive = true;
    const check = () =>
      health().then(
        (h) => alive && setState(h.model_loaded ? "ready" : "loading"),
        () => alive && setState("down"),
      );
    check();
    const timer = setInterval(check, POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  return <Badge {...LABELS[state]} />;
}
