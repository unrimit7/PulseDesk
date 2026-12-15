import hashlib
import hmac
import os
import time


COOKIE_NAME = 'process_dashboard_local_session'
SESSION_SECONDS = 3600


def control_secret():
    value = os.environ.get('PROCESS_DASHBOARD_CONTROL_SECRET', '')
    if len(value) < 32 or len(value) > 256 or not value.isascii():
        return None
    return value.encode('ascii')


def password_matches(password):
    secret = control_secret()
    return bool(secret and hmac.compare_digest(secret, password.encode('utf-8')))


def session_cookie():
    secret = control_secret()
    if not secret:
        return None
    expiry = str(int(time.time()) + SESSION_SECONDS)
    signature = hmac.new(secret, f'process-dashboard-session:{expiry}'.encode('ascii'), hashlib.sha256).hexdigest()
    return f'{expiry}.{signature}'


def valid_cookie(cookie):
    secret = control_secret()
    if not secret or not cookie or len(cookie) > 90:
        return False
    expiry, _, signature = cookie.partition('.')
    if not expiry.isascii() or not expiry.isdecimal() or not signature.isascii() or len(signature) != 64:
        return False
    now = int(time.time())
    if not now < int(expiry) <= now + SESSION_SECONDS:
        return False
    expected = hmac.new(secret, f'process-dashboard-session:{expiry}'.encode('ascii'), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)
