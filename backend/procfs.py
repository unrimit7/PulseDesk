import os
import re
import sys
from dataclasses import dataclass
from pathlib import Path


PROC = Path('/proc')
MAX_PID = 2 ** 31 - 1
MiB = 1024 ** 2
GiB = 1024 ** 3


class Unsupported(Exception):
    pass


@dataclass(frozen=True)
class Proc:
    pid: int
    name: str
    state: str
    parent: int
    ticks: int
    start_ticks: int
    rss: int
    uids: tuple


def safe_name(value, fallback):
    value = ''.join(c for c in value if c.isprintable()).strip()[:100]
    return value if value and not any(c in value for c in '/\\') else fallback


def read_system():
    if sys.platform != 'linux':
        raise Unsupported
    with (PROC / 'stat').open(encoding='ascii') as source:
        lines = source.readlines()
    cpu = [int(value) for value in lines[0].split()[1:9]]
    boot = next((int(line.split()[1]) for line in lines if line.startswith('btime ')), 0)
    mem = {}
    with (PROC / 'meminfo').open(encoding='ascii') as source:
        for line in source:
            name, _, value = line.partition(':')
            if name in {'MemTotal', 'MemAvailable'}:
                mem[name] = int(value.split()[0]) * 1024
    total = mem.get('MemTotal', 0)
    available = mem.get('MemAvailable')
    if len(cpu) < 5 or not boot or not total or available is None:
        raise Unsupported
    return sum(cpu), cpu[3] + cpu[4], boot, total, max(0, min(total, total - available))


def read_proc(pid, fd=None):
    def read(name):
        if fd is None:
            return (PROC / str(pid) / name).read_text(encoding='utf-8', errors='replace')
        with os.fdopen(os.open(name, os.O_RDONLY | os.O_CLOEXEC | os.O_NOFOLLOW, dir_fd=fd),
                       encoding='utf-8', errors='replace') as source:
            return source.read()

    raw = read('stat')
    opening, closing = raw.index('('), raw.rindex(')')
    if int(raw[:opening]) != pid:
        raise ValueError('pid mismatch')
    fields = raw[closing + 2:].split()
    if len(fields) < 22:
        raise ValueError('incomplete process data')
    uid_line = next((line for line in read('status').splitlines() if line.startswith('Uid:')), '')
    uids = tuple(int(part) for part in uid_line.split()[1:])
    return Proc(pid, safe_name(raw[opening + 1:closing], f'PID {pid}'), fields[0], int(fields[1]),
                int(fields[11]) + int(fields[12]), int(fields[19]), max(0, int(fields[21])), uids)


def proc_ids():
    with os.scandir(PROC) as entries:
        return sorted(int(entry.name) for entry in entries if re.fullmatch(r'[0-9]+', entry.name))


def start_time(proc, boot):
    return round(boot + proc.start_ticks / os.sysconf('SC_CLK_TCK'), 6)


def rss_mb(proc):
    return round(proc.rss * os.sysconf('SC_PAGE_SIZE') / MiB, 2)
