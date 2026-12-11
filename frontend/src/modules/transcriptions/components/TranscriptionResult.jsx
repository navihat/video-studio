import { CopyOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Descriptions, Input, Progress, Table } from "antd";
import { useState } from "react";

import { formatSeconds } from "../../../shared/format.js";

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const languageName = (code) => new Intl.DisplayNames(["vi"], { type: "language" }).of(code) ?? code;

export default function TranscriptionResult({ job }) {
  const [copied, setCopied] = useState(false);

  if (job.status === "failed") {
    return <Alert type="error" showIcon message="Không chép lời được" description={job.error} />;
  }

  if (job.status !== "done") {
    return (
      <Card title="Đang chép lời">
        <Progress percent={Math.round((job.done / job.total) * 100)} status="active" />
        <p style={{ marginBottom: 0 }}>
          {job.done === 0
            ? "Đang chuẩn bị. Lần đầu tiên cần tải model khoảng 1,6 GB nên có thể mất vài phút."
            : "Đang nhận dạng giọng nói. Bạn có thể để tab này chạy nền."}
        </p>
      </Card>
    );
  }

  const { result } = job;
  return (
    <Card title="Kết quả">
      <Descriptions
        size="small"
        column={{ xs: 1, sm: 2 }}
        style={{ marginBottom: 16 }}
        items={[
          { key: "lang", label: "Ngôn ngữ", children: languageName(result.language) },
          { key: "len", label: "Độ dài file", children: formatSeconds(result.duration_s) },
          { key: "took", label: "Chép trong", children: formatSeconds(result.elapsed_s) },
          { key: "dev", label: "Chạy bằng", children: result.device === "cuda" ? "GPU" : "CPU" },
        ]}
      />
      {result.segments.length === 0 ? (
        <Alert type="warning" showIcon message="Không nghe thấy lời nói nào trong file này." />
      ) : (
        <>
          <Input.TextArea key={job.id} readOnly defaultValue={result.text} autoSize={{ minRows: 4, maxRows: 14 }} />
          <Button
            icon={<CopyOutlined />}
            style={{ margin: "12px 0 16px" }}
            onClick={async () => {
              await navigator.clipboard.writeText(result.text);
              setCopied(true);
            }}
          >
            {copied ? "Đã chép" : "Chép văn bản"}
          </Button>
          <Table
            size="small"
            pagination={false}
            rowKey={(s) => s.start_s}
            scroll={{ x: true, y: 320 }}
            dataSource={result.segments}
            columns={[
              { title: "Bắt đầu", dataIndex: "start_s", width: 90, render: clock },
              { title: "Kết thúc", dataIndex: "end_s", width: 90, render: clock },
              { title: "Lời", dataIndex: "text" },
            ]}
          />
        </>
      )}
    </Card>
  );
}
