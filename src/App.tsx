import { useState, useEffect } from 'react'
import Sidebar, { type CategoryKey, type Page } from './components/Sidebar'
import Metrics from './components/Metrics'
import Charts from './components/Charts'
import Icon from './components/Icon'
import ProcessList from './components/process/ProcessList'
import Detail from './components/process/Detail'
import SettingsPage from './components/SettingsPage'
import ActivityPage from './components/ActivityPage'
import ReleaseCenter from './components/release/ReleaseCenter'
import { RunGuide } from './components/release/ReleaseDialogs'
import { ConnectionDialog, GuideDialog } from './components/Dialogs'
import useWorkspace from './lib/useWorkspace'
import type { Process } from './types'
import './index.css'
const titles = {downloads:'다운로드 센터', dashboard:'프로세스 대시보드', activity:'작업 기록', settings:'환경 설정'}
export default function App() {
  const w=useWorkspace()
  const [choice,setPage]=useState<Page|null>(null)
  const page=choice ?? (w.localWindows ? 'dashboard' : 'downloads')
  const [category,setCategory]=useState<CategoryKey>('all')
  const [openNav,setOpenNav]=useState(false)
  const [dialog,setDialog]=useState('')
  const [selected,setSelected]=useState<Process|null>(null)
  const [version,setVersion]=useState(0)
  const {data,settings,lastMode}=w
  const title=titles[page]
  const navigate=(p:Page,c:CategoryKey='all')=>{setPage(p);setCategory(c);setOpenNav(false);setSelected(null);window.scrollTo(0,0)}
  const settingsNav=()=>navigate('settings')
  const manageConnection=()=>{
    if(w.localWindows)setDialog('run-guide')
    else if(w.hosted)navigate('downloads')
    else setDialog('connect')
  }
  useEffect(()=>{document.title=`${title} · PulseDesk`},[title])
  useEffect(()=>{
    if(!openNav)return
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpenNav(false)}
    window.addEventListener('keydown',close)
    return()=>window.removeEventListener('keydown',close)
  },[openNav])
  const currentProcess=selected&&data.processes.find(p=>p.pid===selected.pid&&p.started===selected.started)
  const selectedProcess=selected&&(!currentProcess||w.error?{
    ...selected,actions:[],reason:'현재 실행 상태를 확인할 수 없습니다. 목록을 갱신한 뒤 다시 선택하세요.'
  }:currentProcess)
  const update=async()=>{if(page==='activity')setVersion(v=>v+1);else await w.refresh(true)}
  const modeText=w.localWindows?(w.error?'이 PC · 측정 오류':data.sampledAt?'이 PC · 실측':'이 PC · 연결 중'):
    page==='downloads'?'미리보기 환경':!w.ready?'환경 확인 중':lastMode==='demo'?'예시 모드':w.error?'연결 끊김':'실측 모드'
  return <div className="app-shell">
    <Sidebar page={page} category={category} data={data} mode={lastMode} local={w.localWindows} onNav={navigate}
      onSettings={settingsNav} opened={openNav} onClose={()=>setOpenNav(false)}/>
    <div className="main-shell"><header className="topbar">
      <button className="mobile-menu icon-button" aria-label="메뉴 열기" onClick={()=>setOpenNav(true)}><Icon name="panel"/></button>
      <div className="breadcrumb"><Icon name="panel" size={16}/><span>워크스페이스</span><span className="crumb-slash">/</span>
        <b>{page==='dashboard'?'프로세스 모니터':title}</b></div>
      <div className="topbar-right"><span className={`mode-indicator ${lastMode==='demo'?'example':'measured'}`}>
        <i className="dot"/>{modeText}</span><span className="bar-separator"/>
        {page==='downloads'?<button className="connect-btn" onClick={()=>navigate('dashboard')}>
          <Icon name="monitor" size={14}/>대시보드 미리보기<Icon name="arrowUpRight" size={12}/></button>:
          <button className="connect-btn" onClick={manageConnection}><Icon name={w.hosted?'download':'connection'} size={15}/>
            {w.localWindows?'실행 안내':w.hosted?'내 PC에서 실행':'연결 관리'}<Icon name="chevron-right" size={12}/></button>}
      </div></header>
    <main className="main-content">{page==='downloads'?<ReleaseCenter/>:<><div className="page-heading"><div>
      <div className="eyebrow"><i/>{page==='dashboard'?'SYSTEM OVERVIEW':page==='activity'?'ACTIVITY LOG':'PREFERENCES'}</div>
      <h1>{title}</h1><p>{page==='dashboard'?'시스템 리소스와 실행 중인 프로세스를 한눈에 확인하세요.':
        page==='activity'?'프로세스에 수행한 작업과 처리 결과를 확인하세요.':'측정 환경과 프로세스 대시보드의 보기 방식을 관리하세요.'}</p>
      </div>{page!=='settings'&&<div className="refresh-group"><button className="btn refresh-btn" disabled={w.loading} onClick={update}>
        <Icon name="refresh" size={15}/>{w.loading?'갱신 중':'새로고침'}</button>
        {data.sampledAt>0&&<span><Icon name="clock" size={11}/>{lastMode==='demo'?'예시 기준':'마지막 갱신'}
          <b>{new Date(data.sampledAt*1000).toLocaleTimeString('en-GB',{hour12:false})}</b></span>}</div>}</div>
      {w.error&&<div className="error-banner" role="alert"><Icon name="alert" size={16}/>{w.error}
        {data.sampledAt>0&&lastMode==='live'?' 마지막 측정값을 표시합니다.':''}
        <button onClick={()=>w.refresh()}>다시 시도</button></div>}
      {page==='dashboard'?(data.sampledAt===0?<div className="empty-state" role="status"><Icon name={w.error?'alert':'clock'}/>
        <h3>{w.error?'측정 데이터를 표시할 수 없습니다.':'환경 정보를 불러오고 있습니다.'}</h3></div>:
        <div className="dashboard-stack"><Metrics data={data} stale={!!w.error}/><Charts data={data} onGuide={()=>setDialog('guide')}/>
        {!!data.excludedProcesses&&<div className="error-banner"><Icon name="lock" size={15}/>
          권한 제한 또는 측정 중 상태 변경으로 {data.excludedProcesses}개 프로세스를 제외했습니다.</div>}
        <ProcessList key={category} items={data.processes.filter(p=>category==='all'||p.category===category)}
          mode={lastMode} view={settings.view} sort={settings.sort} onView={v=>{void w.save({view:v})}}
          onSort={s=>{void w.save({sort:s})}} onSelect={setSelected} category={category}/>
        <div className="dashboard-foot"><span><i className="dot"/>{lastMode==='demo'?'예시 워크스페이스':data.platform}</span>
          <span>PulseDesk <b>v1.0</b></span></div></div>):
        page==='settings'?<SettingsPage settings={settings} data={data} onSave={w.save} onConnect={manageConnection}
          connectionLabel={w.localWindows?'실행 안내':w.hosted?'내 PC에서 실행':'연결 관리'}/>:<ActivityPage version={version}/>}</>}
    </main></div>
    {dialog==='connect'&&<ConnectionDialog mode={settings.mode} onClose={()=>setDialog('')} onConnect={w.connect}
      onDemo={()=>w.save({mode:'demo'})}/>}
    {dialog==='run-guide'&&<RunGuide onClose={()=>setDialog('')}/>}
    {dialog==='guide'&&<GuideDialog onClose={()=>setDialog('')}/>}
    {selectedProcess&&<Detail process={selectedProcess} mode={lastMode} onClose={()=>setSelected(null)}
      onComplete={()=>{setSelected(null);void w.refresh();setVersion(v=>v+1);w.setNotice('작업을 처리하고 기록에 저장했습니다.')}}/>}
    {w.notice&&<div className="toast" role="status"><Icon name="check" size={16}/>{w.notice}</div>}
  </div>
}
