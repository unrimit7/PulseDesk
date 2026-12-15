import { categoryLabels, type Dashboard, type Mode } from '../types'
import Icon from './Icon'
export type Page = 'downloads' | 'dashboard' | 'activity' | 'settings'
export type CategoryKey = keyof typeof categoryLabels
const categoryIcons = {all:'grid',system:'cpu',app:'box',background:'layers'}
export default function Sidebar({page,category,data,mode,local,onNav,onSettings,onClose,opened}:{
  page:Page;category:CategoryKey;data:Dashboard;mode:Mode;local:boolean;onNav:(p:Page,c?:CategoryKey)=>void;
  onSettings:()=>void;onClose:()=>void;opened:boolean
}) {
  return <>
    {opened&&<button aria-label="메뉴 닫기" className="mobile-scrim" onClick={onClose}/>}
    <aside className={`sidebar ${opened?'opened':''}`}>
      <div className="brand"><span className="brand-icon"><svg width="31" height="29" viewBox="0 0 32 30" role="img" aria-label="펄스데스크 로고">
        <path d="M3 16h6l4-10 5 19 4-13 2.5 4H29" fill="none" stroke="currentColor" strokeWidth="3.4"
          strokeLinejoin="round" strokeLinecap="round"/></svg></span><span>PulseDesk</span>
        <button className="mobile-close icon-button" onClick={onClose} aria-label="메뉴 닫기"><Icon name="close"/></button></div>
      {!local&&<div className="nav-group release-nav"><div className="nav-caption">DEPLOYMENT</div>
        <button className={`nav-item ${page==='downloads'?'active':''}`} aria-current={page==='downloads'?'page':undefined}
          onClick={()=>onNav('downloads')}><Icon name="download" size={17}/><span>다운로드 센터</span></button></div>}
      <div className="nav-group"><div className="nav-caption">WORKSPACE</div>
        <nav aria-label="프로세스 카테고리">{(Object.keys(categoryLabels) as CategoryKey[]).map(k=>
          <button key={k} onClick={()=>onNav('dashboard',k)} className={`nav-item ${page==='dashboard'&&category===k?'active':''}`}
            aria-current={page==='dashboard'&&category===k?'page':undefined}>
            <Icon name={categoryIcons[k]} size={17}/><span>{categoryLabels[k]}</span>
            {page!=='downloads'&&<small>{data.sampledAt?(k==='all'?data.processes.length:data.processes.filter(p=>p.category===k).length):'–'}</small>}
          </button>)}</nav></div>
      <div className="nav-group manage-nav"><div className="nav-caption">MANAGEMENT</div><nav aria-label="대시보드 관리">
        <button className={`nav-item ${page==='activity'?'active':''}`} onClick={()=>onNav('activity')}>
          <Icon name="history" size={17}/><span>작업 기록</span></button>
        <button className={`nav-item ${page==='settings'?'active':''}`} onClick={onSettings}>
          <Icon name="settings" size={17}/><span>환경 설정</span></button></nav></div>
      <div className="side-bottom"><div className="protection-card">
        <div><Icon name="shield" size={16}/><b>안전 보호 모드</b><i className="dot green"/></div>
        <p>{page==='downloads'?<>실측 데이터는 내 컴퓨터에만<br/>안전하게 보관됩니다.</>:<>시스템 필수 프로세스를<br/>안전하게 보호하고 있습니다.</>}</p>
      </div><button className="machine-chip" onClick={onSettings}>
        <span className="device-icon"><Icon name="monitor" size={18}/></span>
        <span><b>{local?'Windows 워크스페이스':mode==='demo'?'대시보드 미리보기':'로컬 워크스페이스'}</b>
          <small><i className={`dot ${mode==='demo'?'amber':'green'}`}/>{local?'이 PC':mode==='demo'?'예시 환경':'측정 환경'}</small></span>
        <Icon name="chevron-down" size={13}/>
      </button></div>
    </aside>
  </>
}
