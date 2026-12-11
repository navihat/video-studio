import { useCallback, useEffect, useState } from "react";

/** Runs `load` on mount; `reload()` runs it again without flashing the loading state. */
export function useAsync(load) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  const reload = useCallback(
    () =>
      load().then(
        (data) => setState({ data, error: null, loading: false }),
        (error) => setState({ data: null, error: error.message, loading: false }),
      ),
    [load],
  );

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...state, reload };
}
