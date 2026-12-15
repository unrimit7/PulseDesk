"""One-process launcher shared by the Windows source ZIP and the Windows executable."""
import os
from pathlib import Path
import socket
import sqlite3
import sys
import threading
import traceback
import webbrowser
LOOPBACK = '127.0.0.1'
FRONTEND = Path(__file__).resolve().parent / 'dist'
def database_path():
    if sys.platform == 'win32':
        app_data = os.environ.get('LOCALAPPDATA')
        base = Path(app_data) if app_data else Path.home() / 'AppData' / 'Local'
        if not base.is_absolute():
            raise ValueError('Windows의 로컬 사용자 데이터 폴더를 확인할 수 없습니다.')
        return base / 'PulseDesk' / 'app.db'
    return Path(os.environ.get('XDG_DATA_HOME') or Path.home() / '.local' / 'share') / 'PulseDesk' / 'app.db'
def create_app():
    # Set startup mode and the private database path before backend imports initialize storage.
    os.environ['PULSEDESK_LOCAL'] = '1'
    os.environ['PROCESS_DASHBOARD_DB_PATH'] = str(database_path())
    if sys.platform == 'win32':
        os.environ['PROCESS_DASHBOARD_ENABLE_CONTROL'] = '0'
        os.environ.pop('PROCESS_DASHBOARD_CONTROL_SECRET', None)
        os.environ.pop('PROCESS_DASHBOARD_LOCAL_ORIGIN', None)
    document = (FRONTEND / 'index.html').read_text(encoding='utf-8')
    if not (FRONTEND / 'assets').is_dir():
        raise FileNotFoundError('빌드된 화면의 assets 폴더가 없습니다.')
    # Mark the local shell independently of API availability, including startup errors.
    edition = 'windows' if sys.platform == 'win32' else 'linux'
    document = document.replace('<head>', f'<head><meta name="pulsedesk-local" content="{edition}">', 1)
    from fastapi.responses import HTMLResponse
    from fastapi.staticfiles import StaticFiles
    from starlette.middleware.trustedhost import TrustedHostMiddleware
    from backend.main import app
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=[LOOPBACK])
    app.mount('/assets', StaticFiles(directory=FRONTEND / 'assets'), name='local-assets')
    @app.get('/', include_in_schema=False)
    def show_dashboard():
        return HTMLResponse(document, headers={
            'Cache-Control': 'no-store',
            'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'self'",
            'X-Frame-Options': 'DENY',
        })
    return app
def open_when_ready(server, stopped, url):
    while not stopped.wait(0.05):
        if not server.started:
            continue
        print(f'\nPulseDesk 주소: {url}', flush=True)
        print('콘솔은 열어 두세요. 종료하려면 이 창에서 Ctrl+C를 누르세요.', flush=True)
        try:
            if sys.platform == 'win32':
                os.startfile(url)
            elif not webbrowser.open(url, new=2):
                raise webbrowser.Error('No default browser')
        except (OSError, NotImplementedError, webbrowser.Error):
            print('브라우저가 자동으로 열리지 않았습니다. 위 주소를 브라우저에 붙여넣으세요.', flush=True)
        return
def run():
    import uvicorn
    app = create_app()
    stopped = threading.Event()
    # Pass the already-bound socket to Uvicorn so the chosen port cannot be taken in between.
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
        if sys.platform == 'win32':
            listener.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        listener.bind((LOOPBACK, 0))
        listener.listen()
        port = listener.getsockname()[1]
        server = uvicorn.Server(uvicorn.Config(
            app, host=LOOPBACK, port=port, loop='asyncio', http='h11', ws='none',
            lifespan='on', workers=1, proxy_headers=False, access_log=False,
            server_header=False, timeout_graceful_shutdown=5,
        ))
        url = f'http://{LOOPBACK}:{port}/'
        threading.Thread(target=open_when_ready, args=(server, stopped, url), daemon=True).start()
        try:
            server.run(sockets=[listener])
        finally:
            stopped.set()
        if not server.started:
            raise RuntimeError('로컬 서버가 정상적으로 시작되지 않았습니다.')
def main():
    try:
        run()
        return 0
    except KeyboardInterrupt:
        return 0
    except FileNotFoundError as exc:
        print(f'PulseDesk를 시작하지 못했습니다: {exc}\nZIP 전체를 압축 해제했는지 확인하세요.', file=sys.stderr)
    except sqlite3.Error as exc:
        print(f'로컬 저장소를 열 수 없습니다: {exc}\n사용자 데이터 폴더의 쓰기 권한과 남은 공간을 확인하세요.', file=sys.stderr)
    except ModuleNotFoundError as exc:
        print(f'필요한 구성 요소가 없습니다: {exc}\n소스판은 start.cmd로 실행하고, 실행판은 전체 ZIP을 다시 압축 해제하세요.', file=sys.stderr)
    except (Exception, SystemExit):
        print('PulseDesk를 시작하거나 유지하지 못했습니다. 아래 메시지와 README를 확인하세요.', file=sys.stderr)
        traceback.print_exc()
    if getattr(sys, 'frozen', False) and sys.stdin is not None and sys.stdin.isatty():
        try:
            input('Enter 키를 누르면 이 창이 닫힙니다. ')
        except (EOFError, KeyboardInterrupt):
            pass
    return 1
if __name__ == '__main__':
    raise SystemExit(main())
