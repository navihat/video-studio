import { Alert, Flex, Skeleton, Table, Typography } from "antd";
import { useCallback } from "react";
import { Link, useSearchParams } from "react-router";

import NeedProject from "../../shared/components/NeedProject.jsx";
import PageHeader from "../../shared/components/PageHeader.jsx";
import Panel from "../../shared/components/Panel.jsx";
import { useAsync } from "../../shared/hooks/useAsync.js";
import { getProject } from "../projects/api.js";
import { useVoices } from "../voices/useVoices.js";
import NarrationCard from "./components/NarrationCard.jsx";

const vi = (n) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });

export default function VoiceoverPage() {
  const [params] = useSearchParams();
  const id = params.get("project");
  return id ? <Voiceover key={id} id={id} /> : <NeedProject />;
}

function Voiceover({ id }) {
  const load = useCallback(() => getProject(id), [id]);
  const { data: project, error, loading, reload } = useAsync(load);
  const { data: voices, error: voicesError } = useVoices();

  if (loading) return <Skeleton active />;
  if (error) return <Alert type="error" showIcon message={error} />;

  return (
    <Flex vertical gap="large">
      <PageHeader
        project={project}
        title="Giọng đọc"
        description="Thời gian từng cảnh được tính từ bản thu này, nên sửa lời đọc ở bước Cảnh & ảnh thì cần tạo lại."
      />

      {voicesError && <Alert type="error" showIcon message={voicesError} />}
      {voices && <NarrationCard project={project} voices={voices} onAttached={reload} />}

      <Panel title="Lời sẽ được đọc">
        <Table
          size="small"
          pagination={false}
          rowKey="id"
          scroll={{ x: true }}
          locale={{
            emptyText: (
              <>
                Chưa có cảnh nào. Soạn lời đọc ở bước <Link to={`/images?project=${id}`}>Cảnh & ảnh</Link>.
              </>
            ),
          }}
          dataSource={project.scenes}
          columns={[
            { title: "#", width: 48, render: (_, __, i) => i + 1 },
            {
              title: "Lời đọc",
              dataIndex: "text",
              render: (text) => text || <Typography.Text type="secondary">Chưa có lời đọc</Typography.Text>,
            },
            {
              title: "Thời gian",
              width: 130,
              render: (_, s) => (s.start_s == null ? "" : `${vi(s.start_s)}–${vi(s.end_s)} giây`),
            },
          ]}
        />
      </Panel>
    </Flex>
  );
}
