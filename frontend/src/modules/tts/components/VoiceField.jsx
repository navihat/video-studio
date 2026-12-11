import { Flex, Tag, Typography } from "antd";
import { memo, useState } from "react";
import { Link } from "react-router";

import VoiceSelect from "../../../shared/components/VoiceSelect.jsx";
import { getSelectedVoice, setSelectedVoice } from "../../voices/selectedVoice.js";

/** Select + detail chips. The current value reaches the form through a hidden input. */
function VoiceField({ voices, name }) {
  const all = [...voices.custom, ...voices.preset];
  const [value, setValue] = useState(() => {
    const saved = getSelectedVoice();
    return all.some((v) => v.id === saved) ? saved : all[0].id;
  });

  const details = (all.find((v) => v.id === value)?.details ?? "").split(" · ").filter(Boolean);

  return (
    <div>
      <label htmlFor="tts-voice">Giọng đọc</label>
      <VoiceSelect
        id="tts-voice"
        voices={voices}
        value={value}
        onChange={(id) => {
          setValue(id);
          setSelectedVoice(id);
        }}
      />
      <input type="hidden" name={name} value={value} />
      <Flex gap="small" wrap style={{ marginTop: 8 }}>
        {details.map((part) => (
          <Tag key={part}>{part}</Tag>
        ))}
      </Flex>
      {!voices.custom.length && (
        <Typography.Text type="secondary">
          Muốn dùng giọng của chính bạn? <Link to="/voices">Nhân bản giọng</Link>
        </Typography.Text>
      )}
    </div>
  );
}

export default memo(VoiceField);
