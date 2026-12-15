import os
import re
import select
import signal
import stat
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit
from .procfs import PROC, read_proc, read_system, start_time
# Exact executable allowlist. Names from /proc alone are never authorization.
SAFE_APPS = {
    '/usr/bin/gnome-calculator': ('GNOME 계산기', 'optional'),
    '/usr/bin/kcalc': ('KCalc', 'optional'),
    '/usr/bin/xcalc': ('XCalc', 'optional'),
    '/usr/bin/xeyes': ('XEyes', 'idle'),
}
PROTECTED_NAMES = {'systemd', 'systemd-logind', 'dbus-daemon', 'dbus-broker', 'polkitd', 'sshd', 'gdm',
                   'gnome-shell', 'plasmashell', 'kwin_wayland', 'kwin_x11', 'Xorg', 'Xwayland', 'containerd',
                   'dockerd', 'auditd', 'avahi-daemon', 'NetworkManager', 'pipewire', 'pipewire-pulse',
                   'wireplumber', 'init', 'supervisord'}
KNOWN_APPS = {'firefox', 'chrome', 'chromium', 'code', 'nautilus', 'dolphin', 'gedit', 'kate', 'libreoffice',
              'soffice.bin', 'gnome-calculato', 'kcalc', 'xcalc', 'xeyes'}
ACTIONS = {'terminate': 'SIGTERM', 'pause': 'SIGSTOP', 'resume': 'SIGCONT'}
class Blocked(Exception):
    def __init__(self, message, status=409):
        super().__init__(message)
        self.status = status
def trusted_regular(location):
    # Every component must be root-owned and not writable by other users.
    for path in (location, *location.parents):
        info = path.lstat()
        if info.st_uid != 0 or info.st_mode & 0o022:
            return False
        if path == location:
            if not stat.S_ISREG(info.st_mode) or info.st_mode & (stat.S_ISUID | stat.S_ISGID):
                return False
        elif not stat.S_ISDIR(info.st_mode):
            return False
    return True
def desktop_session(require_control=True):
    uid = os.geteuid() if sys.platform == 'linux' else 0
    if sys.platform != 'linux' or uid == 0 or os.getuid() != uid:
        return None
    if require_control and (os.environ.get('PROCESS_DASHBOARD_ENABLE_CONTROL') != '1' or
                            not hasattr(os, 'pidfd_open') or not hasattr(signal, 'pidfd_send_signal')):
        return None
    session_id = os.environ.get('XDG_SESSION_ID', '')
    if not re.fullmatch(r'[A-Za-z0-9_-]{1,64}', session_id):
        return None
    try:
        session_file = Path('/run/systemd/sessions') / session_id
        if not trusted_regular(session_file):
            return None
        fields = dict(line.split('=', 1) for line in session_file.read_text(encoding='utf-8').splitlines()
                      if '=' in line and not line.startswith('#'))
        if (fields.get('UID') != str(uid) or fields.get('ACTIVE') != '1' or fields.get('REMOTE') != '0' or
                fields.get('TYPE') not in {'wayland', 'x11'} or fields.get('CLASS') != 'user' or
                not fields.get('SEAT')):
            return None
        runtime = Path('/run/user') / str(uid)
        info = runtime.lstat()
        if not stat.S_ISDIR(info.st_mode) or info.st_uid != uid or info.st_mode & 0o077:
            return None
        # Never advertise control on kernels where opening a pidfd is blocked.
        if require_control:
            os.close(os.pidfd_open(os.getpid()))
        return uid, session_id, fields['TYPE'], str(runtime)
    except (OSError, ValueError):
        return None
def own_desktop_process(proc, session, fd=None):
    if not session or proc.uids != (session[0],) * 4:
        return None
    link = 'exe' if fd is not None else PROC / str(proc.pid) / 'exe'
    try:
        executable = os.readlink(link, dir_fd=fd)
        if executable not in SAFE_APPS or not trusted_regular(Path(executable)):
            return None
        linked = os.stat(link, dir_fd=fd)
        trusted = Path(executable).stat()
        if (linked.st_dev, linked.st_ino) != (trusted.st_dev, trusted.st_ino):
            return None
        if fd is None:
            with (PROC / str(proc.pid) / 'environ').open('rb') as env_file:
                raw = env_file.read(65537)
        else:
            with os.fdopen(os.open('environ', os.O_RDONLY | os.O_CLOEXEC | os.O_NOFOLLOW, dir_fd=fd), 'rb') as env_file:
                raw = env_file.read(65537)
        if len(raw) > 65536:
            return None
        keys = {b'XDG_SESSION_ID', b'XDG_RUNTIME_DIR', b'WAYLAND_DISPLAY', b'DISPLAY'}
        settings = {}
        for chunk in raw.split(b'\0'):
            key, sep, val = chunk.partition(b'=')
            if sep and key in keys:
                if key in settings:
                    return None
                settings[key] = os.fsdecode(val)
        if settings.get(b'XDG_SESSION_ID') != session[1] or settings.get(b'XDG_RUNTIME_DIR') != session[3]:
            return None
        if session[2] == 'wayland':
            current = os.environ.get('WAYLAND_DISPLAY', '')
            if not re.fullmatch(r'wayland-[0-9]+', current) or settings.get(b'WAYLAND_DISPLAY') != current:
                return None
        else:
            current = os.environ.get('DISPLAY', '')
            if not re.fullmatch(r':[0-9]+(?:\.[0-9]+)?', current) or settings.get(b'DISPLAY') != current:
                return None
        return SAFE_APPS[executable]
    except OSError:
        return None
def allowed_actions(proc):
    if proc.state in {'T', 't'}:
        return ['resume'] if proc.state == 'T' else []
    if proc.state in {'R', 'S', 'I'}:
        actions = ['pause', 'terminate']
        if restart_recipe(proc.pid):
            actions.append('restart')
        return actions
    return []
def restart_recipe(pid, fd=None):
    # A stateless display app with a documented, argument-free start is the only recipe.
    # This is additional to trusted executable, ownership, PID and desktop session checks.
    try:
        name = os.readlink('exe' if fd is not None else PROC / str(pid) / 'exe', dir_fd=fd)
        if name != '/usr/bin/xeyes' or not trusted_regular(Path(name)):
            return None
        if fd is None:
            with (PROC / str(pid) / 'cmdline').open('rb') as source:
                argv = source.read(256)
        else:
            with os.fdopen(os.open('cmdline', os.O_RDONLY | os.O_CLOEXEC | os.O_NOFOLLOW, dir_fd=fd), 'rb') as source:
                argv = source.read(256)
        if argv in {b'xeyes\0', b'/usr/bin/xeyes\0'}:
            return name
    except OSError:
        pass
    return None
def protected_chain():
    chain = {0, 1, 2}
    pid = os.getpid()
    while pid > 0 and pid not in chain:
        chain.add(pid)
        try:
            pid = read_proc(pid).parent
        except (OSError, ValueError, IndexError):
            break
    return chain
def classify(proc, session, protected):
    if proc.pid in protected or proc.name in PROTECTED_NAMES:
        return ('system', 'essential', '운영체제·서비스 또는 대시보드 실행에 영향을 줄 수 있어 보호합니다.', [], 'shield')
    if proc.uids and proc.uids[0] == 0:
        return ('system', 'unknown', '관리자 소유 프로세스입니다. 역할과 종료 영향을 확인할 수 없어 보호합니다.', [], 'shield')
    safe = own_desktop_process(proc, session)
    if safe:
        name, importance = safe
        reason = (f'{name}는 장식용 앱입니다. 사용하지 않는 경우에만 종료를 고려하세요.' if importance == 'idle'
                  else f'{name}는 로컬 세션에서 실행한 독립 앱입니다. 진행 중인 내용은 먼저 확인하세요.')
        if not allowed_actions(proc):
            reason += ' 현재 프로세스 상태에서는 제어할 수 없습니다.'
        else:
            reason += (' 기본 실행 방식이 확인되어 재시작할 수 있습니다.' if restart_recipe(proc.pid) else
                       ' 안전한 재실행 방법은 확인되지 않아 재시작은 지원하지 않습니다.')
        return 'app', importance, reason, allowed_actions(proc), 'app'
    if proc.name in KNOWN_APPS:
        return ('app', 'unknown', '앱 이름은 알려져 있지만 실행 파일·소유권·로컬 세션을 모두 확인하지 못해 제어하지 않습니다.', [], 'app')
    return ('background', 'unknown', '역할과 중지 영향을 확인할 수 없어 제어하지 않습니다. 사용량만으로 중지를 권장하지 않습니다.', [], 'terminal')
def deliver_action(pid, started, action):
    session = desktop_session()
    if not session:
        raise Blocked('현재 환경에서 로컬 프로세스 제어가 활성화되지 않았습니다.', 403)
    try:
        pidfd = os.pidfd_open(pid, 0)
    except ProcessLookupError:
        raise Blocked('프로세스가 이미 종료되었습니다.', 404) from None
    except OSError:
        raise Blocked('이 환경에서는 프로세스 식별을 안전하게 검증할 수 없습니다.', 503) from None
    try:
        watcher = select.poll()
        watcher.register(pidfd, select.POLLIN)
        if watcher.poll(0):
            raise Blocked('프로세스가 이미 종료되었습니다.', 404)
        fd = os.open(PROC / str(pid), os.O_RDONLY | os.O_DIRECTORY | os.O_CLOEXEC | os.O_NOFOLLOW)
        try:
            boot = read_system()[2]
            protected = protected_chain()
            for _ in range(2):
                if desktop_session() != session:
                    raise Blocked('로컬 사용자 세션이 변경되어 작업을 중단했습니다.', 403)
                proc = read_proc(pid, fd)
                if start_time(proc, boot) != started or watcher.poll(0):
                    raise Blocked('목록과 현재 프로세스의 식별자가 다릅니다. 새로고침 후 다시 확인하세요.')
                if pid in protected or proc.name in PROTECTED_NAMES or not own_desktop_process(proc, session, fd):
                    raise Blocked('보호되거나 소유권과 실행 파일을 확인할 수 없는 프로세스입니다.', 403)
                if action not in allowed_actions(proc):
                    raise Blocked('프로세스의 현재 상태에서는 이 작업을 할 수 없습니다.')
            if action == 'restart':
                executable = restart_recipe(pid, fd)
                if not executable:
                    raise Blocked('정상 종료와 재실행 방법을 확인할 수 없습니다.')
                signal.pidfd_send_signal(pidfd, signal.SIGTERM, None, 0)
                if not watcher.poll(5000):
                    raise Blocked('정상 종료를 아직 확인하지 못했습니다. 중복 실행하지 않습니다.')
                if desktop_session() != session or not trusted_regular(Path(executable)):
                    raise Blocked('재실행 조건이 변경되어 새 프로세스를 시작하지 않았습니다.')
                keep = {'DISPLAY', 'XAUTHORITY', 'HOME', 'LANG', 'XDG_RUNTIME_DIR', 'XDG_SESSION_ID',
                        'XDG_SESSION_TYPE', 'WAYLAND_DISPLAY'}
                env = {k: v for k, v in os.environ.items() if k in keep}
                subprocess.Popen([executable], shell=False, close_fds=True, env=env,
                                 stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                 start_new_session=True)
            else:
                signal.pidfd_send_signal(pidfd, getattr(signal, ACTIONS[action]), None, 0)
            return proc.name
        finally:
            os.close(fd)
    except (FileNotFoundError, ProcessLookupError):
        raise Blocked('프로세스가 이미 종료되었습니다.', 404) from None
    except PermissionError:
        raise Blocked('현재 사용자에게 이 작업을 수행할 권한이 없습니다.', 403) from None
    except (OSError, ValueError, IndexError):
        raise Blocked('프로세스 상태를 안전하게 검증하지 못했습니다.') from None
    finally:
        os.close(pidfd)
