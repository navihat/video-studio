import { DeleteOutlined } from "@ant-design/icons";
import { Alert, Button, Empty, Flex, List, Popconfirm, Skeleton, Typography } from "antd";
import { useState } from "react";

import Panel from "../../../shared/components/Panel.jsx";
import { formatDate } from "../../../shared/format.js";
import { useAsync } from "../../../shared/hooks/useAsync.js";
import { deleteSkill, listSkills, uploadSkill } from "../api.js";

const kb = (bytes) => `${(bytes / 1024).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} KB`;

/** Style files (SKILL.md) users bring; each project picks one at the Dựng video step. */
export default function SkillsCard() {
  const { data: skills, error: loadError, loading, reload } = useAsync(listSkills);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function upload(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("file");
    if (!file?.size) return setError("Hãy chọn file SKILL.md cần tải lên.");
    setError(null);
    setBusy(true);
    try {
      await uploadSkill(file);
      form.reset();
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    try {
      await deleteSkill(id);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Panel>
      <Flex vertical gap="middle">
        <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
          Tải lên file SKILL.md mô tả phong cách bạn muốn: cách viết kịch bản, kiểu hình, nhịp dựng. Chọn skill cho từng
          dự án ở bước Dựng video. Skill chỉ được lưu lại; người dựng video xem qua rồi mới áp dụng.
        </Typography.Paragraph>

        <form onSubmit={upload}>
          <Flex vertical gap="small" align="start">
            <label htmlFor="skill-file">File SKILL.md (tối đa 200 KB)</label>
            {/* Native input: antd's Input tries to set .value on file inputs, which browsers forbid. */}
            <input id="skill-file" name="file" type="file" accept=".md,text/markdown,text/plain" />
            <Typography.Text type="secondary">
              Đầu file cần khối giữa hai dòng <code>---</code> có <code>name:</code> và <code>description:</code>.
            </Typography.Text>
            <Button htmlType="submit" loading={busy}>
              Tải skill lên
            </Button>
          </Flex>
        </form>

        {(error || loadError) && <Alert type="error" showIcon message={error || loadError} />}
        {loading && <Skeleton active />}
        {skills && (
          <List
            bordered
            dataSource={skills}
            locale={{ emptyText: <Empty description="Chưa có skill nào." /> }}
            renderItem={(skill) => (
              <List.Item
                actions={[
                  <Popconfirm
                    key="delete"
                    title="Xóa skill này? Dự án đang dùng nó sẽ không còn tìm thấy nội dung."
                    okText="Xóa"
                    cancelText="Giữ lại"
                    onConfirm={() => remove(skill.id)}
                  >
                    <Button type="text" icon={<DeleteOutlined />} aria-label={`Xóa skill ${skill.name}`} />
                  </Popconfirm>,
                ]}
              >
                <List.Item.Meta
                  title={skill.name}
                  description={
                    <>
                      <Typography.Paragraph type="secondary" ellipsis={{ rows: 2 }} style={{ margin: 0 }}>
                        {skill.description}
                      </Typography.Paragraph>
                      <Typography.Text type="secondary">
                        {kb(skill.size_bytes)} · tải lên {formatDate(skill.uploaded_at)}
                      </Typography.Text>
                    </>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Flex>
    </Panel>
  );
}
