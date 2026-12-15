import { Alert, Button, Flex, Input, Skeleton, Table, theme } from "antd";
import { useCallback, useState } from "react";
import { useSearchParams } from "react-router";

import NeedProject from "../../shared/components/NeedProject.jsx";
import PageHeader from "../../shared/components/PageHeader.jsx";
import Panel from "../../shared/components/Panel.jsx";
import { getCurrentProject } from "../../shared/currentProject.js";
import { useAsync } from "../../shared/hooks/useAsync.js";
import { getProject } from "../projects/api.js";
import { saveDirection } from "./api.js";

export default function DirectionPage() {
  const [params] = useSearchParams();
  const id = params.get("project") ?? getCurrentProject();
  return id ? <Direction key={id} id={id} /> : <NeedProject />;
}

function Swatch({ color }) {
  const { token } = theme.useToken();
  return <span aria-label={color} style={{ display: "inline-block", width: 18, height: 18, borderRadius: 4, background: color, border: `1px solid ${token.colorBorder}` }} />;
}

const COLUMNS = [
  { title: "Nhân vật", dataIndex: "name" },
  { title: "Áo", dataIndex: "shirt", render: (c) => <Swatch color={c} /> },
  { title: "Dáng", dataIndex: "build" },
  { title: "Tóc", dataIndex: "hair" },
  { title: "Mũ", dataIndex: "hat" },
  { title: "Đồ vật", dataIndex: "prop" },
];

function Direction({ id }) {
  const load = useCallback(() => getProject(id), [id]);
  const { data: project, error, loading } = useAsync(load);
  const [state, setState] = useState({ busy: false, error: null, saved: false, cast: null });

  if (loading) return <Skeleton active />;
  if (error) return <Alert type="error" showIcon message={error} />;

  const direction = {
    cast: project.characters,
    scenes: project.scenes.map((s) => ({ id: s.id, label: s.props.label, bg: s.props.bg, actors: s.props.actors, overlay: s.props.overlay })),
  };

  async function submit(event) {
    event.preventDefault();
    setState((s) => ({ ...s, busy: true, error: null, saved: false }));
    try {
      const body = JSON.parse(new FormData(event.currentTarget).get("direction"));
      const saved = await saveDirection(id, body);
      setState({ busy: false, error: null, saved: true, cast: saved.characters });
    } catch (err) {
      setState((s) => ({ ...s, busy: false, error: err instanceof SyntaxError ? "JSON không hợp lệ. Kiểm tra dấu ngoặc và dấu phẩy." : err.message }));
    }
  }

  return (
    <Flex vertical gap="large">
      <PageHeader
        project={project}
        title="Nhân vật que"
        description="Danh sách nhân vật và việc từng nhân vật làm trong mỗi cảnh. Người dựng video viết phần này từ kịch bản; nhân vật được vẽ và chuyển động bằng Remotion."
      />
      <Panel title="Nhân vật">
        <Table size="small" pagination={false} rowKey="id" columns={COLUMNS} dataSource={state.cast ?? project.characters} locale={{ emptyText: "Chưa có nhân vật." }} />
      </Panel>
      <Panel title="Đạo diễn từng cảnh (JSON)">
        <form onSubmit={submit}>
          <Flex vertical gap="small" align="start" style={{ width: "100%" }}>
            <label htmlFor="direction-json">Nhân vật, vị trí, tư thế theo giây, lời thoại, chữ và biểu tượng của mỗi cảnh</label>
            <Input.TextArea id="direction-json" name="direction" defaultValue={JSON.stringify(direction, null, 2)} autoSize={{ minRows: 10, maxRows: 24 }} style={{ fontFamily: "monospace" }} spellCheck={false} />
            <Button type="primary" htmlType="submit" loading={state.busy}>
              Lưu
            </Button>
            {state.saved && <Alert type="success" showIcon message="Đã lưu." />}
            {state.error && <Alert type="error" showIcon message={state.error} />}
          </Flex>
        </form>
      </Panel>
    </Flex>
  );
}
