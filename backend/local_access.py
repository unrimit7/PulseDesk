"""Platform-independent checks for the same-machine HTTP session."""
import os
from urllib.parse import urlsplit
LOOPBACK_HOSTS = {'localhost', '127.0.0.1', '::1'}
FORWARDED = {'forwarded', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-port', 'x-forwarded-proto',
             'x-real-ip', 'x-original-url', 'x-original-uri', 'x-rewrite-url', 'x-forwarded-prefix'}

def parse_origin(value):
    if not value or any(c.isspace() for c in value):
        return None
    try:
        url = urlsplit(value)
        if (url.scheme not in {'http', 'https'} or not url.hostname or url.username is not None or
                url.password is not None or url.path or url.query or url.fragment):
            return None
        return url.scheme, url.hostname, url.port or (443 if url.scheme == 'https' else 80)
    except ValueError:
        return None
def request_origin(request):
    values = request.headers.getlist('host')
    return parse_origin(f'{request.url.scheme}://{values[0]}') if len(values) == 1 else None
def local_request(request):
    origin = request_origin(request)
    return bool(origin and origin[1] in LOOPBACK_HOSTS and request.client and
                request.client.host in {'127.0.0.1', '::1'} and
                not any(header in request.headers for header in FORWARDED))
def local_write_allowed(request):
    configured = parse_origin(os.environ.get('PROCESS_DASHBOARD_LOCAL_ORIGIN'))
    origins = request.headers.getlist('origin')
    return bool(local_request(request) and configured and configured[1] in LOOPBACK_HOSTS and
                request_origin(request) == configured and len(origins) == 1 and
                parse_origin(origins[0]) == configured and request.headers.get('sec-fetch-site') == 'same-origin')
