import { Button, Flex, Input, Typography } from "antd";

export default function ScriptCard({ onSplit }) {
  return (
    <Flex vertical gap="small" align="start">
        <label htmlFor="image-script">Mỗi dòng là một cảnh</label>
        <Input.TextArea
          id="image-script"
          name="script"
          autoSize={{ minRows: 3, maxRows: 12 }}
          placeholder={"A girl opens the window in the early morning.\nShe walks to school along a rice field."}
        />
        <Typography.Text type="secondary">
          Mỗi dòng thành một cảnh mới ở cuối danh sách, dùng làm cả lời đọc lẫn mô tả ảnh ban đầu; sửa riêng từng phần ở
          từng cảnh. Cảnh đã có vẫn giữ nguyên.
        </Typography.Text>
        <Button onClick={onSplit}>Tách thành cảnh</Button>
    </Flex>
  );
}
