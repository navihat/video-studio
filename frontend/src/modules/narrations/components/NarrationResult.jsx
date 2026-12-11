import { DownloadOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Descriptions, Progress, Table } from "antd";

import { formatSeconds } from "../../../shared/format.js";

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function NarrationResult({ job, voiceNames }) {
  if (job.status === "failed") {
    return <Alert type="error" showIcon message="Không tạo được audio" description={job.error} />;
  }

  if (job.status !== "done") {
    const percent = Math.round((job.done / job.total) * 100);
    return (
      <Card title="Đang tạo audio">
        <Progress percent={percent} status="active" />
        <p style={{ marginBottom: 0 }}>
          {job.status === "queued" ? "Đang chờ tới lượt…" : `Đã đọc ${job.done} / ${job.total} đoạn. Bạn có thể để tab này chạy nền.`}
        </p>
      </Card>
    );
  }

  const { result } = job;
  return (
    <Card title="Kết quả">
      <audio key={result.url} controls src={result.url} style={{ width: "100%" }} />
      <Descriptions
        size="small"
        style={{ marginTop: 16 }}
        column={{ xs: 1, sm: 3 }}
        items={[
          { key: "segments", label: "Số đoạn", children: result.segments.length },
          { key: "len", label: "Dài", children: formatSeconds(result.duration_s) },
          { key: "took", label: "Tạo trong", children: formatSeconds(result.elapsed_s) },
        ]}
      />
      <Table
        size="small"
        pagination={false}
        rowKey="index"
        scroll={{ x: true, y: 280 }}
        style={{ marginBottom: 16 }}
        dataSource={result.segments}
        columns={[
          { title: "#", dataIndex: "index", width: 50, render: (i) => i + 1 },
          { title: "Giọng", dataIndex: "voice", render: (id) => voiceNames[id] ?? id },
          { title: "Bắt đầu", dataIndex: "start_s", render: clock },
          { title: "Kết thúc", dataIndex: "end_s", render: clock },
        ]}
      />
      <Button icon={<DownloadOutlined />} href={result.url} download="bai-giang.wav">
        Tải file WAV
      </Button>
    </Card>
  );
}
