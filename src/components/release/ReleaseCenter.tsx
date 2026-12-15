import { useState } from 'react'
import Icon from '../Icon'
import RuntimeArt from './RuntimeArt'
import DownloadLink from './DownloadLink'
import { RunGuide, SourceDetails, WindowsStatus } from './ReleaseDialogs'
import { useRelease, sizeLabel } from './useRelease'
import './release.css'

const steps = [
  ['download', '소스 내려받기', '전체 소스 ZIP을 내려받고 원하는 폴더에 압축을 풉니다.'],
  ['terminal', '시작 파일 실행', 'Python 3.11 또는 3.12 설치 후 start.cmd를 더블클릭합니다.'],
  ['activity', '실측 목록 확인', '브라우저에서 이 PC의 프로세스와 리소스 사용량을 확인합니다.'],
]
export default function ReleaseCenter() {
  const release = useRelease()
  const [dialog,setDialog] = useState('')
  const file = release.source
  return <div className="release-center"><div className="release-heading"><div>
    <div className="eyebrow"><i/>DEPLOYMENT CENTER</div>
    <h1>다운로드 센터</h1><p>PulseDesk를 내 컴퓨터에서 실행하는 데 필요한 패키지와 가이드를 확인하세요.</p>
  </div><button className="btn guide-btn" onClick={()=>setDialog('guide')}><Icon name="book" size={15}/>실행 가이드</button></div>
    <section className="release-hero" aria-labelledby="edition-heading"><div className="hero-copy">
      <div className="edition-kicker"><span className="edition-light"/>LOCAL EDITION <span className="kicker-line"/>v1.0</div>
      <h2 id="edition-heading">PulseDesk <span>로컬 에디션</span></h2>
      <p>예시가 아닌, 내 PC의 실제 프로세스를 만나보세요.<br/>전체 소스를 내려받아 Windows에서 직접 실행할 수 있습니다.</p>
      <div className="hero-actions">{file ? <DownloadLink file={file}/> : release.state==='loading' ?
        <span className="package-action">배포 파일 확인 중…</span> : <button className="btn" onClick={release.retry}>
          <Icon name="refresh" size={14}/>다운로드 다시 확인</button>}
        <span className="asset-meta">{file ? `ZIP · ${sizeLabel(file.bytes)}` : release.state==='loading'?'': '파일을 확인할 수 없습니다'}</span></div>
    </div><RuntimeArt/><span className="hero-art-caption"><i/>ON-DEVICE RUNTIME</span></section>
    <section aria-labelledby="packages-heading" className="release-section">
      <div className="section-head"><div><Icon name="box" size={18}/><h2 id="packages-heading">배포 패키지</h2></div>
        <span className="section-meta">PACKAGE LIBRARY</span></div>
      <div className="package-grid"><article className="release-package source-package">
        <div className="package-top"><span className="package-icon"><Icon name="code" size={23}/></span>
          <span className={`release-status ${file?'available':'neutral'}`}><i/>{file?'다운로드 가능':release.state==='loading'?'확인 중':'파일 미확인'}</span></div>
        <h3>전체 소스 패키지</h3><p>화면 원본, 로컬 서버, 빌드된 화면과 시작 파일을 담았습니다.</p>
        <div className="package-tags"><span>React + TypeScript</span><span>FastAPI</span><span>SQLite</span></div>
        <div className="package-bottom"><span><Icon name="archive" size={14}/>소스 배포판</span>
          <button onClick={()=>setDialog('source')}>패키지 구성 보기<Icon name="arrow-right" size={14}/></button></div>
      </article><article className="release-package native-package">
        <div className="package-top"><span className="package-icon"><Icon name="windows" size={21}/></span>
          <span className={`release-status ${release.windows?'available':'pending'}`}><i/>{release.windows?'다운로드 가능':'검증 대기'}</span></div>
        <h3>Windows 실행판</h3><p>별도의 개발 환경 없이 실행하는 Windows 전용 패키지입니다.</p>
        <div className="package-tags"><span>Windows x64</span><span>독립 실행형</span></div>
        <div className="package-bottom"><span><Icon name="shield" size={14}/>{release.windows?'검증 완료':'검증 완료 후 제공'}</span>
          {release.windows ? <DownloadLink file={release.windows} small/> : <button onClick={()=>setDialog('windows')}>
            배포 상태 보기<Icon name="arrow-right" size={14}/></button>}</div>
      </article></div></section>
    <section className="quick-start" aria-labelledby="quick-heading"><div className="section-head"><div>
      <Icon name="terminal" size={18}/><h2 id="quick-heading">빠른 시작</h2></div>
      <button className="detail-guide" onClick={()=>setDialog('guide')}>자세한 가이드<Icon name="arrowUpRight" size={13}/></button></div>
      <ol className="quick-grid">{steps.map(([icon,title,desc],i)=><li key={title}>
        <div className="step-number">0{i+1}<span/><Icon name={icon} size={16}/></div>
        <h3>{title}</h3><p>{desc}</p></li>)}</ol></section>
    <div className="local-privacy"><Icon name="lock" size={15}/><p>실측 데이터는 내 PC에만 저장됩니다.</p>
      <span>LOCAL-FIRST</span></div>
    {dialog==='guide' && <RunGuide onClose={()=>setDialog('')}/>}
    {dialog==='source' && <SourceDetails file={file} onClose={()=>setDialog('')}/>}
    {dialog==='windows' && <WindowsStatus onClose={()=>setDialog('')}/>}
  </div>
}
