"""Download only prepackaged release artifacts, never the working tree or user data."""
import hashlib
from functools import lru_cache
from pathlib import Path
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

router = APIRouter()
RELEASES = Path(__file__).resolve().parent.parent / 'release_files'
FILES = {'source': 'PulseDesk-source.zip', 'windows': 'PulseDesk-Windows-x64.zip'}
# Set to the exact SHA-256 only AFTER both Windows acceptance checks in README.
# The presence of a .zip/.exe by itself must never enable a download.
VERIFIED_WINDOWS_SHA256 = None


@lru_cache(maxsize=8)
def file_digest(path, size, modified):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


def describe(kind):
    if kind not in FILES or (kind == 'windows' and not VERIFIED_WINDOWS_SHA256):
        return None
    path = RELEASES / FILES[kind]
    if not path.is_file() or path.is_symlink() or RELEASES.is_symlink():
        return None
    info = path.stat()
    sha = file_digest(path, info.st_size, info.st_mtime_ns)
    if kind == 'windows' and sha != VERIFIED_WINDOWS_SHA256:
        return None
    return {'kind': kind, 'filename': path.name, 'bytes': info.st_size, 'sha256': sha}


@router.get('/api/downloads')
def catalog():
    return {kind: describe(kind) for kind in FILES}


@router.get('/api/downloads/{kind}')
def download(kind: str):
    release = describe(kind)
    if not release:
        raise HTTPException(404, '현재 제공되는 배포 파일이 아닙니다.')
    return FileResponse(RELEASES / release['filename'], media_type='application/zip',
                        filename=release['filename'], headers={'X-Content-Type-Options': 'nosniff'})
