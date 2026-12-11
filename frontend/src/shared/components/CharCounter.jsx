import { Typography } from "antd";
import { memo, useEffect, useState } from "react";

import { formatCount } from "../format.js";

const CHARS_PER_SECOND = 14; // rough speaking rate, only used for the wait estimate

/** Listens to a textarea by id, so the form around it never re-renders while typing. */
function CharCounter({ inputId, max }) {
  const [text, setText] = useState("");

  useEffect(() => {
    const el = document.getElementById(inputId);
    const sync = () => setText(el.value);
    sync();
    el.addEventListener("input", sync);
    return () => el.removeEventListener("input", sync);
  }, [inputId]);

  const length = text.trim().length;
  const wait = length ? ` · ước tính mất khoảng ${Math.max(1, Math.round(length / CHARS_PER_SECOND))} giây` : "";
  return (
    <Typography.Text type="secondary">
      {formatCount(text.length)} / {formatCount(max)}
      {wait}
    </Typography.Text>
  );
}

export default memo(CharCounter);
