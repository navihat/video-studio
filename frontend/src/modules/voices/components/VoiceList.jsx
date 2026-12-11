import { Alert, Button, Empty, Flex, Popconfirm, Typography } from "antd";
import { useState } from "react";
import { useNavigate } from "react-router";

import { formatDate } from "../../../shared/format.js";
import { deleteVoice } from "../api.js";
import { setSelectedVoice } from "../selectedVoice.js";

export default function VoiceList({ voices, onDeleted }) {
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  async function remove(id) {
    setError(null);
    try {
      await deleteVoice(id);
      onDeleted();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!voices.length) {
    return <Empty description="Bạn chưa nhân bản giọng nào. Tải một file ghi âm lên ở phía trên để bắt đầu." />;
  }

  return (
    <Flex vertical gap="middle">
      {error && <Alert type="error" showIcon message={error} />}
      {voices.map((v) => (
        <Flex key={v.id} align="center" justify="space-between" gap="middle" wrap>
          <div>
            <Typography.Text strong>{v.name}</Typography.Text>
            <br />
            <Typography.Text type="secondary">Tạo ngày {formatDate(v.created_at)}</Typography.Text>
          </div>
          <Flex gap="small">
            <Button
              onClick={() => {
                setSelectedVoice(v.id);
                navigate("/tts");
              }}
            >
              Dùng giọng này
            </Button>
            <Popconfirm
              title={`Xóa giọng "${v.name}"?`}
              description="Không thể khôi phục."
              okText="Xóa"
              cancelText="Hủy"
              okButtonProps={{ danger: true }}
              onConfirm={() => remove(v.id)}
            >
              <Button danger>Xóa</Button>
            </Popconfirm>
          </Flex>
        </Flex>
      ))}
    </Flex>
  );
}
