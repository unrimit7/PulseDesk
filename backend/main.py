import math
import sys
import sqlite3
from sqlite3 import Error as SQLiteError
from typing import Literal, Optional, Union
from urllib.parse import parse_qs
from fastapi import FastAPI, HTTPException, Path, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from pydantic import BaseModel, StrictFloat, StrictInt, constr, validator
# Support both `backend.main:app` and `main:app --app-dir backend`.
if not __package__:
    import sys
    from pathlib import Path as FilePath
    sys.path.insert(0, str(FilePath(__file__).resolve().parent.parent))
    __package__ = 'backend'
from . import storage
from .local_access import local_request, local_write_allowed, parse_origin, request_origin
from .procfs import MAX_PID, Unsupported, safe_name
from .releases import router as release_router
WINDOWS = sys.platform == 'win32'
if WINDOWS:
    from .windows_sampler import WindowsSampler
    sampler = WindowsSampler()
else:
    from .policy import Blocked, deliver_action, desktop_session
    from .sampler import sampler
from .session import COOKIE_NAME, SESSION_SECONDS, control_secret, password_matches, session_cookie, valid_cookie
MAX_TIME = 253402300799
Action = Literal['terminate', 'pause', 'resume', 'restart']
class StrictBody(BaseModel):
    class Config:
        extra = 'forbid'
class SettingsPatch(StrictBody):
    interval: Optional[StrictInt] = None
    view: Optional[Literal['list', 'grid']] = None
    sort: Optional[Literal['default', 'name', 'cpu', 'memory']] = None
    mode: Optional[Literal['demo', 'live']] = None
    @validator('interval')
    def valid_interval(cls, value):
        if value not in (2, 5, 10):
            raise ValueError('invalid interval')
        return value
    @validator('view', 'sort', 'mode')
    def non_null(cls, value):
        if value is None:
            raise ValueError('null value')
        return value
class ActionBody(StrictBody):
    started: Union[StrictFloat, StrictInt]
    action: Action
    @validator('started')
    def valid_time(cls, value):
        if not 0 <= value <= MAX_TIME or not math.isfinite(value):
            raise ValueError('invalid time')
        return float(value)
class DemoActionBody(ActionBody):
    name: constr(strict=True, min_length=1, max_length=100)
    pid: StrictInt
    @validator('pid')
    def valid_pid(cls, value):
        if not 0 < value <= MAX_PID:
            raise ValueError('invalid pid')
        return value
    @validator('name')
    def valid_name(cls, value):
        cleaned = safe_name(value, '')
        if not cleaned:
            raise ValueError('invalid name')
        return cleaned
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(release_router)
storage.init_db()
@app.middleware('http')
async def no_cache(request: Request, call_next):
    if WINDOWS and (not local_request(request) or request.headers.get('sec-fetch-site') in {'cross-site', 'same-site'}):
        return JSONResponse({'detail': '이 PC에서 실행한 로컬 주소로 접속하세요.'}, status_code=403)
    response = await call_next(request)
    if request.url.path.startswith('/api/'):
        response.headers['Cache-Control'] = 'no-store'
        response.headers['X-Content-Type-Options'] = 'nosniff'
    return response
@app.exception_handler(RequestValidationError)
async def invalid_parameters(request, exc):
    # Do not echo untrusted request bodies (which may contain paths or credentials).
    return JSONResponse({'detail': '요청값의 형식이 올바르지 않습니다.'}, status_code=422)
@app.exception_handler(SQLiteError)
async def storage_unavailable(request, exc):
    return JSONResponse({'detail': '저장소에 연결할 수 없습니다. 잠시 후 다시 시도하세요.'}, status_code=503)
def require_local_read(request):
    origin = request.headers.get('origin')
    if (not local_request(request) or request.headers.get('sec-fetch-site') in {'same-site', 'cross-site'} or
            (origin and parse_origin(origin) != request_origin(request))):
        raise HTTPException(403, '실제 프로세스는 같은 컴퓨터의 로컬 대시보드에서만 볼 수 있습니다.')
def require_json_write(request):
    content_type = request.headers.get('content-type', '').partition(';')[0].strip().lower()
    if content_type != 'application/json':
        raise HTTPException(415, 'JSON 요청만 허용합니다.')
    if request.headers.get('sec-fetch-site') in {'same-site', 'cross-site'}:
        raise HTTPException(403, '다른 사이트에서는 변경할 수 없습니다.')
    origin = request.headers.get('origin')
    if origin and request.headers.get('sec-fetch-site') != 'same-origin' and (
            not parse_origin(origin) or parse_origin(origin) != request_origin(request)):
        raise HTTPException(403, '다른 사이트에서는 변경할 수 없습니다.')
def require_observer(request):
    # The co-located frontend may read sanitized telemetry, never control a process.
    # Remote observations are limited to the isolated preview workspace.
    if local_request(request):
        return require_local_read(request)
    from pathlib import Path as LocalPath
    from urllib.parse import urlsplit
    ref = urlsplit(request.headers.get('referer', ''))
    in_preview = (LocalPath('/workspace').is_dir() and ref.path.startswith('/v2/preview/') and
                  request.headers.get('sec-fetch-site') == 'same-origin' and
                  ref.netloc == request.headers.get('host', '') and
                  request.client and request.client.host in {'127.0.0.1', '::1'})
    if not in_preview:
        raise HTTPException(403, '이 환경에서는 실측 연결을 허용하지 않습니다. 같은 컴퓨터에서 대시보드를 실행해 주세요.')
@app.get('/api/health')
def health():
    return {'ok': True}
@app.get('/api/runtime')
def runtime(request: Request):
    return {'localWindows': WINDOWS and local_request(request)}
@app.get('/api/dashboard')
def dashboard(request: Request):
    require_observer(request)
    try:
        sample = sampler.dashboard(storage.read_settings()['interval'])
    except Unsupported as error:
        raise HTTPException(503, str(error) or '현재 환경에서는 실제 프로세스 측정값을 읽을 수 없습니다.') from None
    except (OSError, ValueError, IndexError):
        raise HTTPException(503, '시스템의 프로세스 측정값을 읽지 못했습니다.') from None
    if WINDOWS:
        return sample
    if (not local_request(request) or not control_secret() or not desktop_session()
            or not valid_cookie(request.cookies.get(COOKIE_NAME))):
        reason = (' 실제 제어를 사용하려면 로컬 사용자 인증이 필요합니다.' if control_secret() and desktop_session() else
                  ' 현재 환경에서는 안전한 로컬 제어가 활성화되지 않았습니다.')
        return {**sample, 'processes': [({**p, 'actions': [], 'reason': p['reason'] + reason} if p['actions'] else p)
                                        for p in sample['processes']]}
    return sample
@app.get('/api/processes/{pid}/history')
def process_history(request: Request, pid: int = Path(..., ge=1, le=MAX_PID),
                    started: float = Query(..., gt=0, le=MAX_TIME)):
    require_observer(request)
    return {'history': storage.process_history(pid, started)}
@app.post('/api/processes/{pid}/action')
def process_action(request: Request, body: ActionBody, pid: int = Path(..., ge=1, le=MAX_PID)):
    require_json_write(request)
    if WINDOWS:
        raise HTTPException(403, 'Windows에서는 실측 조회만 지원합니다.')
    if not local_write_allowed(request):
        raise HTTPException(403, '실제 제어는 같은 컴퓨터의 로컬 사용자 세션에서만 허용됩니다.')
    ticket = storage.begin_action(pid, body.started, body.action)
    if not valid_cookie(request.cookies.get(COOKIE_NAME)):
        storage.finish_action(ticket, 'blocked')
        raise HTTPException(403, '로컬 사용자 인증을 먼저 진행하세요.')
    try:
        name = deliver_action(pid, body.started, body.action)
    except Blocked as error:
        storage.finish_action(ticket, 'blocked')
        raise HTTPException(error.status, str(error)) from None
    except (OSError, Unsupported):
        storage.finish_action(ticket, 'failed')
        raise HTTPException(503, '현재 환경에서는 작업을 안전하게 수행할 수 없습니다.') from None
    storage.finish_action(ticket, 'success', name)
    sampler.invalidate()
    return {'ok': True, 'result': 'success', 'message': '요청 신호를 전달했습니다. 최신 목록에서 상태를 확인하세요.'}
@app.get('/api/settings')
def get_settings():
    return storage.read_settings()
@app.patch('/api/settings')
def patch_settings(request: Request, body: SettingsPatch):
    require_json_write(request)
    if WINDOWS and body.mode == 'demo':
        raise HTTPException(409, 'Windows 로컬 실행에서는 이 PC의 실측 목록만 표시합니다.')
    return storage.update_settings(body.dict(exclude_unset=True))
@app.get('/api/activity')
def get_activity(request: Request):
    try:
        require_local_read(request)
    except HTTPException:
        return {'items': storage.activity('demo')}
    return {'items': storage.activity()}
@app.get('/api/demo-state')
def get_demo_state():
    return {'states': storage.demo_states()}
@app.post('/api/demo-action')
def demo_action(request: Request, body: DemoActionBody):
    require_json_write(request)
    state, result = storage.record_demo(body.name, body.pid, body.started, body.action)
    if not state:
        raise HTTPException(409, '예시 프로세스의 현재 상태에서는 이 작업을 할 수 없습니다.')
    return {'ok': True, 'state': state, 'result': result, 'mode': 'demo'}
LOGIN_PAGE = '''<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>로컬 사용자 인증</title>
<main><h1>로컬 사용자 인증</h1><p>대시보드를 시작할 때 지정한 제어 암호를 입력하세요.</p>
<form method="post"><label>제어 암호 <input type="password" name="password" maxlength="256" required></label>
<button type="submit">인증 후 돌아가기</button></form><p><a href="/">대시보드로 돌아가기</a></p></main></html>'''
@app.get('/api/local-session', response_class=HTMLResponse)
def local_login(request: Request):
    require_local_read(request)
    if WINDOWS or not control_secret() or not desktop_session():
        raise HTTPException(403, '현재 환경에서 로컬 사용자 인증이 활성화되지 않았습니다.')
    return HTMLResponse(LOGIN_PAGE, headers={
        'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
        'Referrer-Policy': 'no-referrer',
    })
@app.post('/api/local-session')
async def create_local_session(request: Request):
    if WINDOWS or not local_write_allowed(request) or not desktop_session() or not control_secret():
        raise HTTPException(403, '현재 환경에서 로컬 사용자 인증이 활성화되지 않았습니다.')
    content_type = request.headers.get('content-type', '').partition(';')[0].lower().strip()
    if content_type != 'application/x-www-form-urlencoded':
        raise HTTPException(415, '로컬 인증 화면을 사용하세요.')
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > 1024:
            raise HTTPException(413, '인증 요청이 너무 큽니다.')
        body.extend(chunk)
    try:
        passwords = parse_qs(body.decode('ascii'), strict_parsing=True, max_num_fields=1).get('password', [])
    except (UnicodeError, ValueError):
        passwords = []
    if len(passwords) != 1 or not password_matches(passwords[0]):
        raise HTTPException(403, '제어 암호가 올바르지 않습니다.')
    token = session_cookie()
    if not token:
        raise HTTPException(403, '로컬 사용자 인증이 활성화되지 않았습니다.')
    response = RedirectResponse('/', status_code=303)
    response.set_cookie(COOKIE_NAME, token, max_age=SESSION_SECONDS, httponly=True, samesite='strict',
                        secure=request.url.scheme == 'https', path='/api')
    return response
