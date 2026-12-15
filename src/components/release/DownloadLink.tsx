import { APIRoute } from '../../lib/api'
import type { ReleaseFile } from './useRelease'
import Icon from '../Icon'

export default function DownloadLink({ file, small = false }: { file: ReleaseFile; small?: boolean }) {
  return <a className={small ? 'package-action ready' : 'hero-download'}
    download={file.filename} href={APIRoute(`downloads/${file.kind}`)}>
    <Icon name="download" size={small ? 15 : 17}/>
    {file.kind === 'windows' ? 'Windows 실행판 받기' : '전체 소스 ZIP 받기'}
  </a>
}
