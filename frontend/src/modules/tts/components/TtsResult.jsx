import { DownloadOutlined } from "@ant-design/icons";
import { Button, Card, Descriptions } from "antd";

import { formatSeconds } from "../../../shared/format.js";

export default function TtsResult({ result }) {
  return (
    <Card title="Kết quả">
      <audio key={result.id} controls src={result.url} style={{ width: "100%" }} />
      <Descriptions
        size="small"
        style={{ marginTop: 16 }}
        column={{ xs: 1, sm: 3 }}
        items={[
          { key: "voice", label: "Giọng", children: result.voiceName },
          { key: "len", label: "Dài", children: formatSeconds(result.duration_s) },
          { key: "took", label: "Tạo trong", children: formatSeconds(result.elapsed_s) },
        ]}
      />
      <Button icon={<DownloadOutlined />} href={result.url} download="giong-doc.wav">
        Tải file WAV
      </Button>
    </Card>
  );
}
