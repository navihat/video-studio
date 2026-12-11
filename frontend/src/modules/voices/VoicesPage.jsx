import { Alert, Card, Flex, Typography } from "antd";
import { useState } from "react";

import CloneForm from "./components/CloneForm.jsx";
import VoiceList from "./components/VoiceList.jsx";
import { useVoices } from "./useVoices.js";

export default function VoicesPage() {
  const { data, error, loading, reload } = useVoices();
  const [notice, setNotice] = useState(null);

  return (
    <Flex vertical gap="large">
      <header>
        <Typography.Title level={2} style={{ marginTop: 0 }}>
          Giọng của tôi
        </Typography.Title>
        <Typography.Paragraph type="secondary">
          Nhân bản giọng nói từ một đoạn ghi âm ngắn, rồi dùng nó như bất kỳ giọng nào khác.
        </Typography.Paragraph>
      </header>

      <Card title="Nhân bản giọng mới">
        <CloneForm
          onCloned={(voice) => {
            setNotice(`Đã tạo giọng "${voice.name}". Bạn có thể dùng ngay.`);
            reload();
          }}
        />
      </Card>

      <Card title="Giọng đã nhân bản" loading={loading}>
        {notice && <Alert type="success" showIcon message={notice} closable onClose={() => setNotice(null)} style={{ marginBottom: 16 }} />}
        {error ? <Alert type="error" showIcon message={error} /> : <VoiceList voices={data?.custom ?? []} onDeleted={reload} />}
      </Card>
    </Flex>
  );
}
