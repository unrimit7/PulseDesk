from pathlib import Path
import sys
if sys.platform != 'win32':
    raise SystemExit('Build the Windows executable on Windows x64.')
root = Path(SPECPATH).resolve()
datas = [
    (str(root / 'dist' / 'index.html'), 'dist'),
    (str(root / 'dist' / 'assets'), 'dist/assets'),
    (str(root / 'backend' / 'examples.json'), 'backend'),
]
a = Analysis(
    [str(root / 'run_local.py')],
    pathex=[str(root)],
    binaries=[],
    datas=datas,
    hiddenimports=[
        'uvicorn.loops.asyncio',
        'uvicorn.protocols.http.h11_impl',
        'uvicorn.lifespan.on',
        'psutil._pswindows',
    ],
    hookspath=[],
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
)
pyz = PYZ(a.pure)
exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='PulseDesk',
    debug=False,
    strip=False,
    upx=False,
    console=True,
    uac_admin=False,
)
bundle = COLLECT(exe, a.binaries, a.datas, name='PulseDesk', strip=False, upx=False)
