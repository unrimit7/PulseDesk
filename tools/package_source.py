"""Create the offline-UI source distribution from an explicit public-file inventory.
From the project root: npm ci && npm run build && python tools/package_source.py
No recursion into the project, no git archive, no .env/data/logs/uploads.
"""
import hashlib
import re
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
ROOT = Path(__file__).resolve().parents[1]
SOURCES = '''
README.md
start.cmd
run_local.py
build-windows.cmd
PulseDesk.spec
requirements.txt
package.json
package-lock.json
index.html
tsconfig.json
vite.config.ts
tools/package_source.py
backend/__init__.py
backend/main.py
backend/policy.py
backend/procfs.py
backend/sampler.py
backend/session.py
backend/storage.py
backend/releases.py
backend/local_access.py
backend/windows_sampler.py
backend/test_dashboard.py
backend/test_windows.py
backend/examples.json
src/App.tsx
src/demo.ts
src/lib/api.ts
src/lib/useWorkspace.ts
src/types.ts
src/main.tsx
src/index.css
src/vite-env.d.ts
src/components/ActivityPage.tsx
src/components/Charts.tsx
src/components/Dialogs.tsx
src/components/Icon.tsx
src/components/Metrics.tsx
src/components/Modal.tsx
src/components/SettingsPage.tsx
src/components/Sidebar.tsx
src/components/process/Detail.tsx
src/components/process/Logos.tsx
src/components/process/ProcessList.tsx
src/components/process/ProcessTrend.tsx
src/components/process/detail.css
src/components/process/process.css
src/components/release/ReleaseCenter.tsx
src/components/release/ReleaseDialogs.tsx
src/components/release/RuntimeArt.tsx
src/components/release/DownloadLink.tsx
src/components/release/useRelease.ts
src/components/release/release.css
src/styles/layout.css
src/styles/overview.css
src/styles/panels.css
src/styles/responsive.css
src/vibe-design/base.css
src/vibe-design/fonts.css
src/vibe-design/index.css
src/vibe-design/manifest.json
src/vibe-design/overrides.css
src/vibe-design/tokens.css
src/vibe-design/fonts/OFL.txt
src/vibe-design/fonts/geist-mono-latin.woff2
src/vibe-design/fonts/pretendard-400.woff2
src/vibe-design/fonts/pretendard-600.woff2
'''.split()
def inventory(root):
    # Only include the entrypoints referenced by the production HTML and their exact font assets.
    html = (root / 'dist/index.html').read_text(encoding='utf-8')
    paths = re.findall(r'(?:src|href)="(/assets/index-[\w-]+\.(?:js|css))"', html)
    if len(paths) != 2 or {Path(p).suffix for p in paths} != {'.js', '.css'}:
        raise ValueError('Local UI missing. Run npm run build -- --base=/ first.')
    css = (root / ('dist' + next(p for p in paths if p.endswith('.css')))).read_text(encoding='utf-8')
    fonts = sorted(set(re.findall(r'/assets/((?:geist-mono-latin|pretendard-(?:400|600))-[\w-]+\.woff2)', css)))
    if len(fonts) != 3:
        raise ValueError('Built offline fonts are missing.')
    return SOURCES + ['dist/index.html', *('dist' + p for p in paths), *('dist/assets/' + p for p in fonts)]
def build_source(root=ROOT):
    root = Path(root).resolve()
    included = inventory(root)
    for name in included:
        path = root / name
        if path.resolve() != path or not path.is_file():
            raise ValueError(f'Missing or linked package file: {name}')
    output = root / 'release_files' / 'PulseDesk-source.zip'
    output.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=output.parent, delete=False, suffix='.tmp') as stream:
        temp = Path(stream.name)
    try:
        with ZipFile(temp, 'w', ZIP_DEFLATED) as archive:
            for name in included:
                data = (root / name).read_bytes()
                if name.endswith('.cmd'):
                    data = data.replace(b'\r\n', b'\n').replace(b'\n', b'\r\n')
                item = ZipInfo('PulseDesk/' + name, date_time=(2025, 1, 1, 0, 0, 0))
                item.external_attr = 0o100644 << 16
                archive.writestr(item, data, compress_type=ZIP_DEFLATED)
        with ZipFile(temp) as archive:
            if archive.testzip() is not None or len(archive.namelist()) != len(set(included)):
                raise ValueError('Package verification failed.')
        temp.chmod(0o644)
        temp.replace(output)
    finally:
        temp.unlink(missing_ok=True)
    return output
if __name__ == '__main__':
    archive = build_source()
    print(f'{archive.name}: {archive.stat().st_size} bytes, sha256={hashlib.sha256(archive.read_bytes()).hexdigest()}')
