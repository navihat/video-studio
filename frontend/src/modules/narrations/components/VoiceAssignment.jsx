import { Flex, Radio, Typography } from "antd";
import { memo, useEffect, useState } from "react";

import VoiceSelect from "../../../shared/components/VoiceSelect.jsx";
import { getSelectedVoice } from "../../voices/selectedVoice.js";
import { NARRATOR, parseScript, speakersOf } from "../script.js";

/**
 * Chooses single or multi-voice mode and one voice per speaker found in the script.
 * Listens to the script textarea itself; the form reads the result from hidden inputs
 * named "mode" and "voice:<speaker>".
 */
function VoiceAssignment({ voices, textId }) {
  const all = [...voices.custom, ...voices.preset];
  const [multi, setMulti] = useState(false);
  const [speakers, setSpeakers] = useState([NARRATOR]);
  const [picked, setPicked] = useState({}); // speaker -> voice id, kept when speakers change

  useEffect(() => {
    const el = document.getElementById(textId);
    const sync = () => setSpeakers(multi ? speakersOf(parseScript(el.value, true)) : [NARRATOR]);
    sync();
    el.addEventListener("input", sync);
    return () => el.removeEventListener("input", sync);
  }, [textId, multi]);

  // Default: the saved voice for the first speaker, then different voices for the others.
  const defaultFor = (index) => {
    const saved = getSelectedVoice();
    const start = Math.max(0, all.findIndex((v) => v.id === saved));
    return all[(start + index) % all.length].id;
  };
  const voiceOf = (speaker, index) => picked[speaker] ?? defaultFor(index);

  return (
    <div>
      <Radio.Group
        value={multi ? "multi" : "single"}
        onChange={(e) => setMulti(e.target.value === "multi")}
        options={[
          { value: "single", label: "Một người đọc (bài giảng, audiobook)" },
          { value: "multi", label: "Nhiều giọng (hội thoại)" },
        ]}
      />
      <input type="hidden" name="mode" value={multi ? "multi" : "single"} />
      {multi && (
        <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
          Viết mỗi lượt thoại trên một dòng theo dạng <strong>Tên: lời thoại</strong>. Dòng không có tên dùng giọng "Không ghi tên".
        </Typography.Paragraph>
      )}
      <Flex vertical gap="small" style={{ marginTop: 12 }}>
        {speakers.map((speaker, i) => (
          <div key={speaker}>
            <label htmlFor={`voice-${i}`}>
              {multi ? (speaker === NARRATOR ? "Không ghi tên" : speaker) : "Giọng đọc"}
            </label>
            <VoiceSelect
              id={`voice-${i}`}
              voices={voices}
              value={voiceOf(speaker, i)}
              onChange={(id) => setPicked((p) => ({ ...p, [speaker]: id }))}
            />
            <input type="hidden" name={`voice:${speaker}`} value={voiceOf(speaker, i)} />
          </div>
        ))}
      </Flex>
    </div>
  );
}

export default memo(VoiceAssignment);
