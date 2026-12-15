import { Alert, Button, Flex, Input, Select, Typography } from "antd";
import { useState } from "react";

import Panel from "../../../shared/components/Panel.jsx";
import { useAsync } from "../../../shared/hooks/useAsync.js";
import { listSkills, updateProject } from "../../projects/api.js";

const MAX_CHARS = 2000;

/** The skill and free-text wishes for whoever renders the video. */
export default function RequestCard({ project }) {
  const [state, setState] = useState({ busy: false, error: null, saved: false });
  const { data: skills } = useAsync(listSkills);
  const [skillId, setSkillId] = useState(project.skill?.id ?? null);
  const options = (skills ?? []).map((s) => ({ value: s.id, label: s.name }));
  // The chosen skill may have been deleted since; keep showing its name.
  if (skills && skillId && !options.some((o) => o.value === skillId)) {
    options.push({ value: skillId, label: `${project.skill?.name ?? "Skill"} (đã bị xóa)` });
  }

  async function submit(event) {
    event.preventDefault();
    setState({ busy: true, error: null, saved: false });
    try {
      const data = new FormData(event.currentTarget);
      await updateProject(project.id, { request: data.get("request"), skill_id: data.get("skill_id") || null });
      setState({ busy: false, error: null, saved: true });
    } catch (err) {
      setState({ busy: false, error: err.message, saved: false });
    }
  }

  return (
    <Panel title="Yêu cầu cho video" description="Người dựng video đọc phần này trước khi dựng.">
      <form onSubmit={submit} onInput={() => state.saved && setState({ ...state, saved: false })}>
        <Flex vertical gap="small" align="start" style={{ width: "100%" }}>
          <label htmlFor="project-skill">Skill phong cách</label>
          <Select
            id="project-skill"
            allowClear
            style={{ width: "100%" }}
            placeholder={skills?.length ? "Không chọn: người dựng video tự quyết" : "Chưa có skill. Tải lên ở trang Dự án."}
            options={options}
            value={skillId}
            onChange={(next) => {
              setSkillId(next ?? null);
              setState((s) => ({ ...s, saved: false }));
            }}
          />
          <input type="hidden" name="skill_id" value={skillId ?? ""} />
          <label htmlFor="project-request" style={{ marginTop: 8 }}>
            Giọng điệu, nhịp độ, cảm xúc, điều cần tránh
          </label>
          <Input.TextArea
            id="project-request"
            name="request"
            defaultValue={project.request}
            maxLength={MAX_CHARS}
            showCount
            autoSize={{ minRows: 3, maxRows: 10 }}
            placeholder="Ví dụ: giọng ấm áp, nhịp chậm, kết thúc nhẹ nhàng."
          />
          {state.error && <Alert type="error" showIcon message={state.error} />}
          <Flex gap="small" align="center">
            <Button htmlType="submit" loading={state.busy}>
              Lưu yêu cầu
            </Button>
            {state.saved && <Typography.Text type="success">Đã lưu.</Typography.Text>}
          </Flex>
        </Flex>
      </form>
    </Panel>
  );
}
