# Windows 프로세스 및 시스템 자원 측정 (psutil 기반, 읽기 전용)
"""Read-only Windows measurements. No process handle is ever used for control."""
import os
import threading
import time
from dataclasses import dataclass
from .procfs import GiB, MiB, Unsupported, safe_name
from .storage import persist_sample, system_history


CORE = {
    # 커널/세션 관리자
    'system', 'registry', 'smss.exe',
    # 보안/인증
    'csrss.exe', 'wininit.exe', 'winlogon.exe', 'lsass.exe', 'lsm.exe',
    'consent.exe', 'logonui.exe', 'userinit.exe',
    # 서비스 관리
    'services.exe', 'svchost.exe', 'spoolsv.exe', 'msdtc.exe',
    # UI/셸
    'dwm.exe', 'explorer.exe', 'sihost.exe', 'ctfmon.exe',
    'taskhostw.exe', 'taskhost.exe',
    'shellexperiencehost.exe', 'startmenuexperiencehost.exe',
    'applicationframehost.exe', 'textinputhost.exe', 'lockapp.exe',
    # 디바이스/드라이버
    'fontdrvhost.exe', 'audiodg.exe', 'wudfhost.exe',
    # Windows 구성 요소
    'dllhost.exe', 'conhost.exe', 'runtimebroker.exe',
    'rundll32.exe', 'msiexec.exe',
    'wmiprvse.exe', 'wmiapsrv.exe',
    'backgroundtaskhost.exe', 'mobsync.exe', 'wsmprovhost.exe',
    # 오류 보고
    'werfault.exe', 'wermgr.exe',
    # 검색
    'searchindexer.exe', 'searchhost.exe', 'searchapp.exe',
    'searchprotocolhost.exe', 'searchfilterhost.exe',
    # Defender/보안
    'msmpeng.exe', 'mssense.exe', 'nissrv.exe', 'mpcmdrun.exe',
    'smartscreen.exe', 'sgrmbroker.exe',
    'securityhealthservice.exe', 'securityhealthsystray.exe',
    # 업데이트/Office
    'trustedinstaller.exe', 'wuauclt.exe', 'musnotification.exe',
    'tiworker.exe', 'usocoreworker.exe', 'compattelrunner.exe',
    'officeclicktorun.exe',
    # 네트워크
    'wlanext.exe',
}

# 반드시 C:\Windows 하위에서 실행되어야 하는 핵심 프로세스 (위장 여부 검사 대상)
CORE_STRICT = {
    'csrss.exe', 'wininit.exe', 'winlogon.exe', 'lsass.exe', 'services.exe',
    'svchost.exe', 'dwm.exe', 'smss.exe', 'lsm.exe', 'spoolsv.exe',
    'fontdrvhost.exe', 'sihost.exe', 'ctfmon.exe', 'taskhostw.exe',
    'audiodg.exe', 'conhost.exe', 'dllhost.exe', 'runtimebroker.exe',
    'rundll32.exe', 'msiexec.exe', 'consent.exe', 'logonui.exe',
    'userinit.exe', 'werfault.exe', 'wermgr.exe', 'smartscreen.exe',
    'searchprotocolhost.exe', 'searchfilterhost.exe',
}

APP_LOGOS = {
    # 편집기/IDE
    'notepad.exe': 'app', 'notepad++.exe': 'app', 'wordpad.exe': 'app',
    'code.exe': 'code', 'cursor.exe': 'code', 'devenv.exe': 'app',
    'sublime_text.exe': 'app', 'atom.exe': 'app',
    # 브라우저
    'chrome.exe': 'chrome', 'msedge.exe': 'edge', 'firefox.exe': 'app',
    'brave.exe': 'app', 'opera.exe': 'app', 'whale.exe': 'app',
    # 오피스/생산성
    'outlook.exe': 'app', 'winword.exe': 'app', 'excel.exe': 'app',
    'powerpnt.exe': 'app', 'onenote.exe': 'app',
    'msaccess.exe': 'app', 'mspub.exe': 'app',
    # 커뮤니케이션
    'teams.exe': 'app', 'slack.exe': 'app', 'discord.exe': 'app',
    'zoom.exe': 'app', 'kakaotalk.exe': 'app', 'line.exe': 'app',
    'telegram.exe': 'app', 'skype.exe': 'app',
    # 미디어
    'spotify.exe': 'spotify', 'vlc.exe': 'app', 'wmplayer.exe': 'app',
    'obs64.exe': 'app', 'obs.exe': 'app',
    # 개발/터미널
    'powershell.exe': 'terminal', 'pwsh.exe': 'terminal',
    'cmd.exe': 'terminal', 'wt.exe': 'terminal',
    'python.exe': 'app', 'python3.exe': 'app', 'node.exe': 'app',
    # 클라우드/동기화
    'onedrive.exe': 'app', 'dropbox.exe': 'app', 'googledrivefs.exe': 'app',
    # 게임/런처
    'steam.exe': 'app', 'epicgameslauncher.exe': 'app',
    # 유틸리티
    'calc.exe': 'app', 'calculatorapp.exe': 'app', 'mspaint.exe': 'app',
    'mstsc.exe': 'app', '7zfm.exe': 'app', 'winrar.exe': 'app',
}

FIELDS = ['pid', 'name', 'create_time', 'cpu_times', 'memory_info', 'status', 'username', 'exe']

_WINDOWS_ROOT = os.environ.get('SystemRoot', r'C:\Windows').casefold()


def classify(pid, name, owner, current_user, exe=None):
    name_lower = name.casefold()

    # 커널 프로세스 (PID 4 = System, exe 없음)
    if pid == 4 or name_lower in {'system', 'registry'}:
        return ('system', 'essential', '시스템 커널 프로세스입니다. 종료할 수 없습니다.', 'shield')

    if name_lower in CORE:
        # exe 경로가 확인 가능하고 CORE_STRICT 대상이면 Windows 폴더 위치 검증
        if exe and name_lower in CORE_STRICT:
            if not exe.casefold().startswith(_WINDOWS_ROOT):
                return ('background', 'suspicious',
                        f'시스템 프로세스와 같은 이름이지만 Windows 폴더 밖에서 실행 중입니다: {exe} — '
                        '악성 프로그램일 수 있으니 경로를 확인하세요.',
                        'terminal')
        return ('system', 'essential',
                '시스템 운영 또는 보안에 연관된 프로세스입니다. 종료하지 않으십시오.', 'shield')

    if not owner or not current_user or owner.casefold() != current_user.casefold():
        return ('background', 'unknown',
                '현재 사용자가 소유하지 않아 확인할 수 없는 프로세스입니다.', 'lock')

    if name_lower in APP_LOGOS:
        return ('app', 'optional',
                '알려진 응용 프로그램입니다. Windows에서 회수할 수 있습니다.', APP_LOGOS[name_lower])

    return ('background', 'unknown',
            '배경이나 역할을 확인하지 못했습니다. 과부하 발생 시 종료를 고려하십시오.', 'terminal')


@dataclass
class Snapshot:
    wall: float
    total: float
    idle: float
    mem: object
    processes: dict
    excluded: int


class WindowsSampler:
    def __init__(self, provider=None):
        self.provider = provider
        self.lock = threading.Lock()
        self.previous = None
        self.sample = None
        self.measured = 0.0

    def capture(self):
        if self.provider is None:
            try:
                import psutil
            except ImportError:
                raise Unsupported('Windows 성능 측정 모듈이 설치되지 않았습니다. start.cmd를 다시 실행하세요.') from None
            self.provider = psutil
        ps = self.provider
        wall = time.time()
        times = ps.cpu_times()
        # interrupt/dpc는 system과 별도 필드이므로 모두 합산해야 정확한 total이 됨
        total = (times.user + times.system + times.idle
                 + getattr(times, 'interrupt', 0.0)
                 + getattr(times, 'dpc', 0.0))
        mem = ps.virtual_memory()
        if total <= 0 or mem.total <= 0 or not (0 <= mem.available <= mem.total):
            raise Unsupported('Windows 시스템 성능 데이터를 읽을 수 없습니다.')
        try:
            user = ps.Process().username()
        except ps.Error:
            user = None
        processes = {}
        excluded = 0
        ps.process_iter.cache_clear()
        for p in ps.process_iter(FIELDS, ad_value=None):
            try:
                item = p.info
                pid, started = item['pid'], item['create_time']
                if pid == 0:  # Idle 시간은 system total로 이미 반영됨
                    continue
                cpu, memory = item['cpu_times'], item['memory_info']
                if not started or not cpu or memory is None or not item['status']:
                    excluded += 1
                    continue
                name = safe_name(item['name'] or '', f'PID {pid}')
                status = {
                    'running': 'running', 'sleeping': 'sleeping', 'idle': 'sleeping',
                    'stopped': 'paused', 'disk-sleep': 'sleeping', 'waking': 'sleeping',
                    'zombie': 'sleeping', 'dead': 'sleeping', 'wake-kill': 'sleeping',
                }.get(item['status'])
                if not status:
                    excluded += 1
                    continue
                category, importance, reason, logo = classify(
                    pid, name, item['username'], user, item['exe'])
                key = (pid, started)
                processes[key] = (cpu.user + cpu.system, {
                    'pid': pid, 'started': started, 'name': name, 'category': category,
                    'importance': importance, 'reason': reason, 'logo': logo, 'actions': [],
                    'status': status, 'memory': round(memory.rss / MiB, 2),
                })
            except (ps.NoSuchProcess, ps.AccessDenied):
                excluded += 1
        return Snapshot(wall, total, times.idle, mem, processes, excluded)

    def dashboard(self, interval):
        with self.lock:
            age = time.monotonic() - self.measured
            if self.sample and age < interval:
                return self.sample
            first = self.previous
            need_first = first is None or age > max(30, interval * 3)

        # 캡처는 lock 밖에서 수행하여 다른 요청 블로킹 방지
        try:
            if need_first:
                first = self.capture()
                time.sleep(.3)
            current = self.capture()
        except (OSError, RuntimeError):
            raise Unsupported('Windows 프로세스 조회가 차단되었거나 실패했습니다.') from None

        delta = current.total - first.total
        if delta <= 0:
            raise Unsupported('CPU 측정 델타를 확인할 수 없습니다. 잠시 후 다시 시도하세요.')
        processes = []
        excluded = current.excluded
        for key, (ticks, row) in current.processes.items():
            baseline = first.processes.get(key)
            if baseline is None and key[1] < first.wall:
                excluded += 1
                continue
            tick_delta = ticks - (baseline[0] if baseline else 0)
            if tick_delta < 0:
                excluded += 1
                continue
            processes.append({**row, 'cpu': round(min(100, tick_delta / delta * 100), 2)})
        if not processes:
            raise Unsupported('현재 측정값에서 유효한 프로세스가 없습니다.')
        mem = current.mem
        used = mem.total - mem.available
        now = time.time()
        sample = {
            'sampledAt': now, 'platform': 'Windows',
            'processes': sorted(processes, key=lambda p: p['pid']),
            'excludedProcesses': excluded,
            'cpu': round(max(0, min(100, (1 - (current.idle - first.idle) / delta) * 100)), 2),
            'memory': round(used / mem.total * 100, 2),
            'memoryUsed': round(used / GiB, 2),
            'memoryTotal': round(mem.total / GiB, 2),
        }
        persist_sample(sample)
        sample['history'] = system_history(now)

        with self.lock:
            # 다른 스레드가 먼저 계산한 경우 더 최신 값 우선
            if self.sample and time.monotonic() - self.measured < interval:
                return self.sample
            self.sample, self.previous, self.measured = sample, current, time.monotonic()
        return sample
