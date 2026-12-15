import { Button, Empty } from "antd";
import { Link, Navigate } from "react-router";

import { getCurrentProject } from "../currentProject.js";

/** Shown by a workflow step opened without ?project=; goes back to the last project when there is one. */
export default function NeedProject() {
  const saved = getCurrentProject();
  if (saved) return <Navigate to={`?project=${saved}`} replace />;
  return (
    <Empty description="Chưa chọn dự án. Mỗi bước trong quy trình làm việc trên một dự án.">
      <Link to="/projects">
        <Button type="primary">Chọn hoặc tạo dự án</Button>
      </Link>
    </Empty>
  );
}
