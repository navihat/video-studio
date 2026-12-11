import { useAsync } from "../../shared/hooks/useAsync.js";
import { listVoices } from "./api.js";

/** { data: { preset, custom }, error, loading, reload }. Shared with the tts module. */
export const useVoices = () => useAsync(listVoices);
