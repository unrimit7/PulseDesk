import os
import sys
import json
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
def database_path():
    if configured := os.environ.get('PROCESS_DASHBOARD_DB_PATH'):
        return Path(configured).expanduser()
    if sys.platform == 'win32':
        return Path(os.environ.get('LOCALAPPDATA') or Path.home() / 'AppData' / 'Local') / 'PulseDesk' / 'app.db'
    workspace = Path('/workspace')
    if workspace.is_dir() and os.access(workspace, os.W_OK):
        return workspace / 'data' / 'app.db'
    data_home = Path(os.environ.get('XDG_DATA_HOME') or Path.home() / '.local' / 'share')
    return data_home / 'process-dashboard' / 'app.db'
DB_PATH = database_path()
DEFAULTS = {'interval': 5, 'view': 'list', 'sort': 'default', 'mode': 'demo'}
RETENTION_SECONDS = 7 * 24 * 3600  # 샘플 데이터 7일 보관
@contextmanager
def get_db():
    DB_PATH.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), timeout=5)
    conn.row_factory = sqlite3.Row
    try:
        with conn:
            yield conn
    finally:
        conn.close()
def init_db():
    with get_db() as conn:
        conn.execute('PRAGMA journal_mode = WAL')
        conn.executescript('''
            CREATE TABLE IF NOT EXISTS items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS dashboard_settings (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                interval INTEGER NOT NULL CHECK (interval IN (2, 5, 10)),
                view TEXT NOT NULL CHECK (view IN ('grid', 'list')),
                sort TEXT NOT NULL CHECK (sort IN ('default','name','cpu','memory')),
                mode TEXT NOT NULL CHECK (mode IN ('demo', 'live'))
            );
            INSERT OR IGNORE INTO dashboard_settings VALUES (1, 5, 'list', 'default', 'demo');
            CREATE TABLE IF NOT EXISTS dashboard_samples (
                time REAL PRIMARY KEY,
                cpu REAL NOT NULL,
                memory REAL NOT NULL,
                memory_used REAL NOT NULL,
                memory_total REAL NOT NULL
            );
            CREATE TABLE IF NOT EXISTS dashboard_process_info (
                pid INTEGER NOT NULL,
                started REAL NOT NULL,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                importance TEXT NOT NULL,
                reason TEXT NOT NULL,
                PRIMARY KEY (pid, started)
            );
            CREATE TABLE IF NOT EXISTS dashboard_process_samples (
                pid INTEGER NOT NULL,
                started REAL NOT NULL,
                time REAL NOT NULL,
                cpu REAL NOT NULL,
                memory REAL NOT NULL,
                PRIMARY KEY (pid, started, time)
            ) WITHOUT ROWID;
            CREATE TABLE IF NOT EXISTS dashboard_activity (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                time REAL NOT NULL,
                name TEXT NOT NULL,
                pid INTEGER NOT NULL,
                started REAL NOT NULL,
                action TEXT NOT NULL,
                result TEXT NOT NULL,
                mode TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS dashboard_demo_state (
                pid INTEGER PRIMARY KEY,
                started REAL NOT NULL,
                state TEXT NOT NULL CHECK (state IN ('paused','running','terminated'))
            );
            CREATE TABLE IF NOT EXISTS dashboard_examples (
                pid INTEGER PRIMARY KEY,
                started REAL NOT NULL,
                name TEXT NOT NULL,
                importance TEXT NOT NULL,
                data TEXT NOT NULL
            );
        ''')
        if sys.platform == 'win32':
            conn.execute("UPDATE dashboard_settings SET mode='live' WHERE id=1 AND mode != 'live'")
        catalog = json.loads(Path(__file__).with_name('examples.json').read_text(encoding='utf-8'))
        columns = {row[1] for row in conn.execute('PRAGMA table_info(dashboard_process_samples)')}
        if 'status' not in columns:
            conn.execute('ALTER TABLE dashboard_process_samples ADD COLUMN status TEXT')
        if 'owner_uid' not in columns:
            conn.execute('ALTER TABLE dashboard_process_samples ADD COLUMN owner_uid INTEGER')
        conn.executemany('INSERT OR IGNORE INTO dashboard_examples VALUES (?, ?, ?, ?, ?)',
                         [(p['pid'], p['started'], p['name'], p['importance'], json.dumps(p, ensure_ascii=False))
                          for p in catalog])
def read_settings():
    with get_db() as conn:
        row = conn.execute('SELECT interval, view, sort, mode FROM dashboard_settings WHERE id = 1').fetchone()
        return dict(row) if row else DEFAULTS.copy()
def update_settings(changes):
    with get_db() as conn:
        conn.execute('''UPDATE dashboard_settings SET
            interval = COALESCE(?, interval), view = COALESCE(?, view),
            sort = COALESCE(?, sort), mode = COALESCE(?, mode) WHERE id = 1''',
            tuple(changes.get(name) for name in ('interval', 'view', 'sort', 'mode')))
        return dict(conn.execute('SELECT interval, view, sort, mode FROM dashboard_settings WHERE id = 1').fetchone())
def persist_sample(sample):
    with get_db() as conn:
        conn.execute('INSERT INTO dashboard_samples VALUES (?, ?, ?, ?, ?)', (
            sample['sampledAt'], sample['cpu'], sample['memory'], sample['memoryUsed'], sample['memoryTotal'],
        ))
        conn.executemany('''INSERT INTO dashboard_process_info VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(pid, started) DO UPDATE SET name = excluded.name, category = excluded.category,
              importance = excluded.importance, reason = excluded.reason
            WHERE name != excluded.name OR category != excluded.category
              OR importance != excluded.importance OR reason != excluded.reason''', (
            (p['pid'], p['started'], p['name'], p['category'], p['importance'], p['reason']) for p in sample['processes']
        ))
        conn.executemany('INSERT INTO dashboard_process_samples VALUES (?, ?, ?, ?, ?, ?, ?)', (
            (p['pid'], p['started'], sample['sampledAt'], p['cpu'], p['memory'], p['status'], p.get('ownerUid'))
            for p in sample['processes']
        ))
        # 보관 기간 초과 데이터 삭제 (7일)
        cutoff = sample['sampledAt'] - RETENTION_SECONDS
        conn.execute('DELETE FROM dashboard_samples WHERE time < ?', (cutoff,))
        conn.execute('DELETE FROM dashboard_process_samples WHERE time < ?', (cutoff,))
def system_history(sampled_at):
    with get_db() as conn:
        rows = conn.execute('''SELECT time, cpu, memory FROM dashboard_samples
            WHERE time BETWEEN ? AND ? ORDER BY time DESC LIMIT 1801''', (sampled_at - 3600, sampled_at)).fetchall()
        return [dict(row) for row in reversed(rows)]
def process_history(pid, started):
    with get_db() as conn:
        rows = conn.execute('''SELECT time, cpu, memory FROM dashboard_process_samples
            WHERE pid = ? AND started = ? ORDER BY time DESC LIMIT 120''', (pid, started)).fetchall()
        return [dict(row) for row in reversed(rows)]
def activity(audit_mode=None):
    with get_db() as conn:
        rows = conn.execute('''SELECT id, time, name, action, result, mode FROM dashboard_activity
            WHERE (? IS NULL OR mode = ?) ORDER BY id DESC LIMIT 100''', (audit_mode, audit_mode)).fetchall()
        return [dict(row) for row in rows]
def begin_action(pid, started, action):
    with get_db() as conn:
        cursor = conn.execute('''INSERT INTO dashboard_activity (time, name, pid, started, action, result, mode)
            VALUES (?, ?, ?, ?, ?, 'pending', 'live')''', (time.time(), f'PID {pid}', pid, started, action))
        return cursor.lastrowid
def finish_action(action_id, result, name=None):
    with get_db() as conn:
        conn.execute('UPDATE dashboard_activity SET result = ?, name = COALESCE(?, name) WHERE id = ?',
                     (result, name, action_id))
def demo_states():
    with get_db() as conn:
        return {str(row['pid']): row['state'] for row in conn.execute('SELECT pid, state FROM dashboard_demo_state')}
def record_demo(name, pid, started, action):
    with get_db() as conn:
        conn.execute('BEGIN IMMEDIATE')
        example = conn.execute('SELECT started, name, importance FROM dashboard_examples WHERE pid = ?', (pid,)).fetchone()
        if (not example or example['started'] != started or example['name'] != name or
                example['importance'] not in {'optional', 'idle'}):
            return None, 'blocked'
        row = conn.execute('SELECT state FROM dashboard_demo_state WHERE pid = ? AND started = ?', (pid, started)).fetchone()
        state = row['state'] if row else 'running'
        transitions = {
            'pause': {'running': 'paused'}, 'resume': {'paused': 'running'},
            'terminate': {'running': 'terminated', 'paused': 'terminated'},
            'restart': {'running': 'running', 'paused': 'running', 'terminated': 'running'},
        }
        new_state = transitions[action].get(state)
        result = 'success' if new_state else 'blocked'
        if new_state:
            conn.execute('''INSERT INTO dashboard_demo_state VALUES (?, ?, ?)
                ON CONFLICT(pid) DO UPDATE SET started = excluded.started, state = excluded.state''',
                (pid, started, new_state))
        conn.execute('''INSERT INTO dashboard_activity (time, name, pid, started, action, result, mode)
            VALUES (?, ?, ?, ?, ?, ?, 'demo')''', (time.time(), name, pid, started, action, result))
        return new_state, result
