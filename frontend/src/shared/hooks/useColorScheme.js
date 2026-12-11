import { useSyncExternalStore } from "react";

const query = window.matchMedia("(prefers-color-scheme: dark)");
const subscribe = (cb) => {
  query.addEventListener("change", cb);
  return () => query.removeEventListener("change", cb);
};

/** "dark" or "light", following the OS setting. */
export const useColorScheme = () => useSyncExternalStore(subscribe, () => (query.matches ? "dark" : "light"));
