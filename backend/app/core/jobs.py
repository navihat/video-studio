"""Background jobs for work that takes about as long as its output (audio, video).

One worker per store; progress lives in memory, so jobs are gone after a restart
(finished files stay on disk).
"""

import copy
import threading
import uuid
from collections import OrderedDict
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor

from app.core.errors import InvalidInput, NotFound


class JobStore:
    def __init__(self, name: str, max_kept: int = 20) -> None:
        self._executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix=name)
        self._jobs: OrderedDict[str, dict] = OrderedDict()
        self._lock = threading.Lock()
        self._max_kept = max_kept

    def create(self, total: int) -> dict:
        job = {"id": uuid.uuid4().hex, "status": "queued", "done": 0, "total": total, "result": None, "error": None}
        with self._lock:
            self._jobs[job["id"]] = job
            while len(self._jobs) > self._max_kept:
                self._jobs.popitem(last=False)
        return copy.deepcopy(job)

    def start(self, job_id: str, fn: Callable[..., None], *args) -> None:
        """Runs fn(job_id, *args) on the worker; fn reports through update()."""
        self._executor.submit(fn, job_id, *args)

    def update(self, job_id: str, **fields) -> None:
        with self._lock:
            if job_id in self._jobs:
                self._jobs[job_id].update(fields)

    def begin(self, job_id: str) -> bool:
        """Marks a queued job as running; False if it was cancelled while waiting."""
        with self._lock:
            job = self._jobs.get(job_id)
            if job is None or job["status"] != "queued":
                return False
            job["status"] = "running"
            return True

    def cancel(self, job_id: str) -> None:
        with self._lock:
            job = self._jobs.get(job_id)
            if job is None:
                raise NotFound("Không tìm thấy tác vụ này.")
            if job["status"] != "queued":
                raise InvalidInput("Chỉ hủy được tác vụ đang chờ.")
            job["status"] = "cancelled"

    def get(self, job_id: str) -> dict:
        with self._lock:
            if job_id not in self._jobs:
                raise NotFound("Không tìm thấy tác vụ này. Có thể máy chủ đã khởi động lại, hãy tạo lại.")
            return copy.deepcopy(self._jobs[job_id])
