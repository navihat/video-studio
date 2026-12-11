import { Select } from "antd";

const toOption = (v) => ({ value: v.id, label: v.name });

/** Searchable voice picker with "my voices" and presets grouped. `voices` is { preset, custom }. */
export default function VoiceSelect({ voices, ...props }) {
  const options = [
    ...(voices.custom.length ? [{ label: "Giọng của tôi", options: voices.custom.map(toOption) }] : []),
    { label: "Giọng có sẵn", options: voices.preset.map(toOption) },
  ];
  return <Select style={{ width: "100%" }} showSearch={{ optionFilterProp: "label" }} options={options} {...props} />;
}
