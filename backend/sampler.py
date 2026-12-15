import os
import threading
import time
from .policy import classify, desktop_session, protected_chain
from .procfs import GiB, MiB, PROC, proc_ids, read_proc, read_system, start_time
from .storage import persist_sample, system_history
class Sampler:
    def __init__(self):
        self.lock = threading.Lock()
        self.previous = None
        self.sample = None
        self.monotonic_at = 0.0
    def capture(self):
        total_ticks, idle_ticks, boot, memory_total, memory_used = read_system()
        procs = {}
        for pid in proc_ids():
            try:
                fd = os.open(PROC / str(pid), os.O_RDONLY | os.O_DIRECTORY | os.O_CLOEXEC | os.O_NOFOLLOW)
                try:
                    proc = read_proc(pid, fd)
                    if proc.state not in {'X', 'x', 'Z'}:
                        procs[(pid, proc.start_ticks)] = proc
                finally:
                    os.close(fd)
            except (OSError, ValueError, IndexError):
                # A process may exit or be hidden by the system while we scan.
                continue
        return total_ticks, idle_ticks, boot, memory_total, memory_used, procs
    def dashboard(self, interval):
        with self.lock:
            if self.sample and time.monotonic() - self.monotonic_at < interval:
                return self.sample
            if self.previous is None or time.monotonic() - self.monotonic_at > max(30, interval * 3):
                self.previous = self.capture()
                time.sleep(0.25)
            snapshot = self.capture()
            measured_at = time.time()
            total, idle, boot, memory_total, memory_used, procs = snapshot
            previous_total, previous_idle, previous_boot, _, _, previous_procs = self.previous
            total_delta = total - previous_total if boot == previous_boot else 0
            def percent(numerator, denominator):
                return round(max(0.0, min(100.0, 100 * numerator / denominator)), 2) if denominator > 0 else 0.0
            protected = protected_chain()
            session = desktop_session(require_control=False)
            processes = []
            for key, proc in procs.items():
                previous = previous_procs.get(key)
                cpu = percent(proc.ticks - previous.ticks, total_delta) if previous else 0.0
                category, importance, reason, actions, logo = classify(proc, session, protected)
                if not proc.uids:
                    reason = '소유권을 확인할 수 없어 제어하지 않습니다.'
                if proc.state in {'T', 't'}:
                    status = 'paused'
                elif proc.state == 'R':
                    status = 'running'
                else:
                    status = 'sleeping'
                processes.append({'pid': proc.pid, 'started': start_time(proc, boot), 'name': proc.name,
                                  'category': category, 'importance': importance, 'reason': reason,
                                  'cpu': cpu, 'memory': round(proc.rss * self.page_size / MiB, 2), 'status': status,
                                  'actions': actions, 'logo': logo, 'ownerUid': proc.uids[0] if proc.uids else None})
            sample = {'cpu': percent(total_delta - (idle - previous_idle), total_delta),
                      'memory': percent(memory_used, memory_total), 'memoryUsed': round(memory_used / GiB, 2),
                      'memoryTotal': round(memory_total / GiB, 2), 'sampledAt': measured_at, 'platform': 'Linux',
                      'processes': processes}
            persist_sample(sample)
            sample['history'] = system_history(measured_at)
            self.sample, self.previous, self.monotonic_at = sample, snapshot, time.monotonic()
            return sample
    @property
    def page_size(self):
        return os.sysconf('SC_PAGE_SIZE')
    def invalidate(self):
        with self.lock:
            self.sample = None
sampler = Sampler()
