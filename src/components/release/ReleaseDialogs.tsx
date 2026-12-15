import { useState } from 'react'
import Icon from '../Icon'
import Modal from '../Modal'
import type { ReleaseFile } from './useRelease'
import { sizeLabel } from './useRelease'
import DownloadLink from './DownloadLink'
const groups = [
  ['src/', 'React · TypeScript 화면 원본'],
  ['backend/', 'FastAPI 서버 · 실측 수집기 · SQLite 저장'],
  ['dist/', '빌드된 화면과 오프라인 글꼴'],
  ['start.cmd', 'Windows 소스판 시작 파일'],
  ['run_local.py', '로컬 서버와 브라우저 실행기'],
  ['README.md', '한국어 설치 · 빌드 · 확인 안내'],
]
export function SourceDetails({file, onClose}: {file: ReleaseFile | null; onClose: () => void}) {
  return <Modal title="전체 소스 패키지 구성" icon="code" onClose={onClose}>
    <div className="dialog-body release-dialog"><p>화면 원본과 실행에 필요한 빌드 결과물을 함께 제공합니다.</p>
      <dl className="file-inventory">{groups.map(([name,desc]) => <div key={name}>
        <dt><Icon name={name.endsWith('/') ? 'folder' : 'file'} size={15}/>{name}</dt><dd>{desc}</dd>
      </div>)}</dl>
      {file && <div className="hash-block"><b>{file.filename} · {sizeLabel(file.bytes)}</b>
        <small>SHA-256</small><code>{file.sha256}</code></div>}
      <p className="release-hint"><Icon name="lock" size={14}/>개인 측정 이력과 제어 암호는 포함하지 않습니다.</p>
      <p>소스판은 Python 3.11/3.12 x64와 첫 설치 시 인터넷이 필요합니다. Windows 일반 사용자 PC에서의 실행 검증은 아직 완료되지 않았습니다.</p>
    </div><div className="dialog-actions"><button className="btn" onClick={onClose}>닫기</button>
      {file && <DownloadLink file={file} small/>}</div></Modal>
}
export function WindowsStatus({onClose}: {onClose: () => void}) {
  return <Modal title="Windows 실행판 배포 상태" icon="windows" onClose={onClose}>
    <div className="dialog-body release-dialog"><span className="release-status pending"><i/>검증 대기</span>
      <h3>아직 실행판을 배포하지 않습니다.</h3>
      <p>Python 설치가 필요 없는 실행판은 Windows 일반 사용자 계정에서 아래 항목을 확인한 뒤 제공합니다.</p>
      <ul className="verify-list"><li>배포 ZIP 압축 해제 후 PulseDesk.exe 실행</li>
        <li>로컬 브라우저에서 실측 목록과 이력 확인</li><li>새로 연 앱의 PID를 작업 관리자와 대조</li></ul>
      <div className="info-note"><Icon name="info" size={16}/>지금은 전체 소스 ZIP과 start.cmd를 이용해 주세요.</div>
    </div><div className="dialog-actions"><button className="btn primary" onClick={onClose}>확인</button></div></Modal>
}
const guideSections = [
  {label: '처음 실행', items: [
    ['Python 준비', '64비트 Windows에 Python 3.11 또는 3.12(64비트)를 설치하세요. Python 실행기(py) 또는 PATH 등록이 필요합니다.'],
    ['ZIP 압축 풀기', '전체 소스 ZIP을 받은 뒤 마우스 오른쪽 버튼 → 모두 압축 풀기를 선택하세요. 압축 파일 안에서 실행하지 마세요.'],
    ['대시보드 열기', '압축을 푼 PulseDesk 폴더의 start.cmd를 더블클릭하세요. 처음 한 번은 인터넷으로 필요한 구성 요소를 설치합니다. 실행 중에는 검은색 콘솔 창을 열어 두세요.'],
  ]},
  {label: '실측 확인', items: [
    ['내 PC 연결 확인', '자동으로 열린 대시보드의 주소는 127.0.0.1로 시작합니다. 상단의 ‘이 PC · 실측’ 표시는 예시가 아닌 로컬 측정값을 뜻합니다.'],
    ['PID 대조', '메모장을 새로 열고 Ctrl + Shift + Esc로 작업 관리자를 여세요. 세부 정보에서 notepad.exe의 PID를 확인한 뒤 대시보드에서 같은 숫자를 검색하세요. 목록 갱신까지 잠시 기다리세요.'],
    ['안전하게 종료', '브라우저를 닫아도 서버는 실행 중입니다. 콘솔에서 Ctrl + C를 눌러 종료하세요. 측정 이력은 사용자별 로컬 저장소에 남습니다.'],
  ]},
  {label: '문제 해결', items: [
    ['시작 파일이 보이지 않아요', '파일 탐색기에서 파일 이름 확장명을 표시하세요. PulseDesk 폴더의 start.cmd가 시작 파일입니다. README.md에서 전체 안내를 읽을 수 있습니다.'],
    ['브라우저가 열리지 않아요', '콘솔 창에 출력된 127.0.0.1 주소를 브라우저에 직접 입력하세요. 포트 번호는 실행할 때마다 달라질 수 있습니다.'],
    ['측정이나 설치가 실패해요', '콘솔 메시지를 확인하고 Python 버전, 최초 설치 시 인터넷 연결, 사용자 폴더의 쓰기 권한을 확인한 뒤 다시 실행하세요. 관리자 권한은 필요하지 않습니다.'],
  ]},
]
export function RunGuide({onClose}: {onClose: () => void}) {
  const [tab,setTab] = useState(0)
  return <Modal title="로컬 실행 가이드" icon="book" onClose={onClose}>
    <div className="dialog-body release-dialog"><div className="guide-tabs" aria-label="가이드 섹션">
      {guideSections.map((s,i)=><button key={s.label} aria-pressed={i===tab} onClick={()=>setTab(i)}>{s.label}</button>)}
    </div><ol className="manual-steps">{guideSections[tab].items.map(([title,desc],i)=><li key={title}>
      <span>{String(i+1).padStart(2,'0')}</span><div><h3>{title}</h3><p>{desc}</p></div></li>)}</ol></div>
    <div className="dialog-actions"><button className="btn primary" onClick={onClose}>확인</button></div></Modal>
}
