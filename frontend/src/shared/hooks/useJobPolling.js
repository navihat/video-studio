import { useEffect } from "react";

const POLL_MS = 1000;

/** While `job` is queued or running, re-fetches it every second through `fetchJob(id)`. */
export function useJobPolling(job, setJob, fetchJob) {
  useEffect(() => {
    if (!job || job.status === "done" || job.status === "failed") return;
    const timer = setTimeout(async () => {
      try {
        setJob(await fetchJob(job.id));
      } catch (err) {
        setJob({ ...job, status: "failed", error: err.message });
      }
    }, POLL_MS);
    return () => clearTimeout(timer);
  }, [job, setJob, fetchJob]);
}
