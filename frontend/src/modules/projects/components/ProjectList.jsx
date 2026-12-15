import { Alert, Button, Empty, Flex, Input, Skeleton, Tabs, Typography } from "antd";
import { useState } from "react";
import { useNavigate } from "react-router";

import { clearCurrentProject, getCurrentProject } from "../../../shared/currentProject.js";
import { useAsync } from "../../../shared/hooks/useAsync.js";
import { createProject, deleteProject, listProjects } from "../api.js";
import ProjectCard from "./ProjectCard.jsx";
import SkillsCard from "./SkillsCard.jsx";

const STEPS = [
  ["Cảnh & ảnh", "Viết lời đọc và tạo ảnh cho từng cảnh."],
  ["Giọng đọc", "Chọn giọng, máy đọc cả video một lần."],
  ["Dựng video", "Gửi yêu cầu, nhận video dọc 9:16."],
];

function Projects() {
  const { data: projects, error: loadError, loading, reload } = useAsync(listProjects);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const current = getCurrentProject();

  async function create(event) {
    event.preventDefault();
    const title = new FormData(event.currentTarget).get("title").trim();
    if (!title) return setError("Hãy đặt tên cho dự án.");
    setError(null);
    setBusy(true);
    try {
      const project = await createProject(title);
      navigate(`/images?project=${project.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function remove(id) {
    try {
      await deleteProject(id);
      if (getCurrentProject() === id) clearCurrentProject();
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Flex vertical gap="large">
      <form onSubmit={create}>
        <label htmlFor="project-title">Tên dự án mới</label>
        <Flex gap="small" wrap>
          <Input
            id="project-title"
            name="title"
            maxLength={120}
            placeholder="Ví dụ: Cô bé áo mưa vàng"
            style={{ flex: "1 1 280px", maxWidth: 480 }}
          />
          <Button type="primary" htmlType="submit" loading={busy}>
            Tạo dự án
          </Button>
        </Flex>
      </form>

      {(error || loadError) && <Alert type="error" showIcon message={error || loadError} />}
      {loading && <Skeleton active />}
      {projects && projects.length === 0 && (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <Flex vertical gap={4} align="center">
              <Typography.Text strong>Chưa có dự án nào</Typography.Text>
              <Typography.Text type="secondary">Đặt tên ở trên để bắt đầu. Mỗi video đi qua ba bước sau khi tạo:</Typography.Text>
              <ol style={{ textAlign: "left", margin: "8px 0 0", paddingInlineStart: 20 }}>
                {STEPS.map(([name, text]) => (
                  <li key={name}>
                    <Typography.Text strong>{name}.</Typography.Text> <Typography.Text type="secondary">{text}</Typography.Text>
                  </li>
                ))}
              </ol>
            </Flex>
          }
        />
      )}
      {projects?.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} current={p.id === current} onDelete={remove} />
          ))}
        </div>
      )}
    </Flex>
  );
}

export default function ProjectList() {
  return (
    <Flex vertical gap="middle">
      <header>
        <Typography.Title level={2} style={{ margin: 0 }}>
          Dự án
        </Typography.Title>
        <Typography.Paragraph type="secondary" style={{ margin: "4px 0 0", maxWidth: 680 }}>
          Mỗi dự án là một video dọc 9:16. Lời đọc, ảnh và giọng đọc được lưu trên máy chủ để dựng thành video.
        </Typography.Paragraph>
      </header>
      <Tabs
        items={[
          { key: "projects", label: "Dự án", children: <Projects /> },
          { key: "skills", label: "Skill phong cách", children: <SkillsCard /> },
        ]}
      />
    </Flex>
  );
}
