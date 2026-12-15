import { useEffect, useState, useRef } from 'react'
import { type Process, type Mode, categoryLabels } from '../../types'
import { request } from '../../lib/useWorkspace'
import Icon from '../Icon'
import Modal from '../Modal'
import ProcessLogo from './Logos'
import { ImportanceBadge, ProcessStatus, memValue } from './ProcessList'
import ProcessTrend from './ProcessTrend'
import './detail.css'
const verbs:Record<string,string>={terminate:'종료',pause:'일시 정지',resume:'재개',restart:'재시작'}
const icons:Record<string,string>={terminate:'stop',pause:'pause',resume:'play',restart:'refresh'}
const impact:Record<string,string>={terminate:'프로세스를 종료하면 진행 중인 작업이 중단되며 저장하지 않은 내용이 사라질 수 있습니다.',
  pause:'일시 정지하면 앱의 화면과 백그라운드 작업이 멈춥니다. 메모리는 유지되며 재개할 수 있습니다.',
  resume:'정지된 작업을 다시 시작합니다. 프로세스가 CPU와 다른 시스템 자원을 다시 사용합니다.',
  restart:'프로세스를 종료한 후 다시 실행합니다. 저장하지 않은 내용과 진행 중인 작업은 유지되지 않을 수 있습니다.'}
export default function Detail({process:p,mode,onClose,onComplete}:{process:Process;mode:Mode;onClose:()=>void;onComplete:()=>void}) {
  const [action,setAction]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const d=dialog.current
    d?.showModal()
    return ()=>d?.close()
  },[])
  const run=async()=>{
    if(busy||!p.actions.includes(action))return
    setBusy(true);setError('')
    try {
      await request(mode==='demo'?'demo-action':`processes/${p.pid}/action`,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(mode==='demo'?{pid:p.pid,name:p.name,started:p.started,action}:{started:p.started,action})})
      onComplete()
    } catch(e){setError(e instanceof Error?e.message:'작업 요청을 처리하지 못했습니다.')}
    finally{setBusy(false)}
  }
  return <><dialog ref={dialog} className="detail-drawer" aria-labelledby="detail-title"
    onCancel={e=>{e.preventDefault();if(!action)onClose()}} onClick={e=>{
      if(e.target===e.currentTarget&&e.clientX<e.currentTarget.getBoundingClientRect().left&&!action)onClose()}}>
    <header className="detail-header"><Icon name="panel" size={16}/><span>프로세스 상세</span>
      <button className="icon-button" onClick={onClose} aria-label="상세 창 닫기"><Icon name="close" size={17}/></button></header>
    <div className="detail-content"><div className="detail-eyebrow">PROCESS INSPECTOR</div>
      <div className="detail-name"><ProcessLogo logo={p.logo} size={47}/><div><h2 id="detail-title">{p.name}</h2>
        <span>PID {p.pid}<i/> {categoryLabels[p.category]}</span></div></div>
      <div className="detail-badges"><ImportanceBadge p={p}/><ProcessStatus p={p}/><span className="detail-mode">{mode==='demo'?'예시 환경':'실측 환경'}</span></div>
      <div className="detail-metrics"><div><span><Icon name="cpu" size={15}/>CPU 사용률</span><b>{p.cpu.toFixed(1)}<small>%</small></b></div>
        <div><span><Icon name="memory" size={15}/>메모리 사용량</span><b>{memValue(p.memory).split(' ')[0]}<small>{memValue(p.memory).split(' ')[1]}</small></b></div></div>
      <ProcessTrend p={p} mode={mode}/>
      <section className="detail-section"><h3>프로세스 정보</h3><dl className="detail-info"><dt>상태</dt><dd><ProcessStatus p={p}/></dd>
        <dt>시작 시각</dt><dd>{new Date(p.started*1000).toLocaleString('ko-KR',{hour12:false})}</dd>
        <dt>프로세스 ID</dt><dd>{p.pid}</dd><dt>카테고리</dt><dd>{categoryLabels[p.category]}</dd></dl></section>
      <section className="detail-section"><h3><Icon name="shield" size={16}/>중요도 분류 근거</h3><p>{p.reason}</p></section>
      <section className="detail-section control-section"><h3>프로세스 제어</h3><div className="control-actions">
        {[p.status==='paused'?'resume':'pause','restart','terminate'].map(a=><button key={a} className={`btn ${a==='terminate'?'danger':''}`}
          disabled={!p.actions.includes(a)} onClick={()=>{setError('');setAction(a)}}><Icon name={icons[a]} size={14}/>{verbs[a]}</button>)}</div>
        <div className="detail-note"><Icon name={p.actions.length?'info':'lock'} size={14}/>
          <span>{!p.actions.length?'이 프로세스는 보호 정책에 따라 조회만 가능합니다.':mode==='demo'?
            '예시 작업은 실제 컴퓨터의 프로세스에 영향을 주지 않습니다.':'실행 직전 프로세스 식별자와 현재 권한을 다시 확인합니다.'}</span></div>
      </section>
    </div></dialog>
    {action&&<Modal title={`프로세스 ${verbs[action]} 확인`} icon="alert" onClose={busy?()=>{}:()=>setAction('')}>
      <div className="dialog-body"><div className="target-process"><ProcessLogo logo={p.logo} size={36}/><div><b>{p.name}</b>
        <small>PID {p.pid} · {mode==='demo'?'예시 환경':'실제 프로세스'}</small></div></div>
        <p>{impact[action]}</p>{mode==='demo'&&<div className="info-note"><Icon name="info" size={15}/>예시 환경에서만 실행되는 모의 작업입니다.</div>}
        {error&&<p className="inline-error" role="alert">{error}</p>}
      </div><div className="dialog-actions"><button className="btn" onClick={()=>setAction('')} disabled={busy}>취소</button>
        <button className={`btn ${action==='terminate'?'danger':'primary'}`} onClick={run} disabled={busy||!p.actions.includes(action)}>
          {busy?'처리 중…':`${verbs[action]} 실행`}</button></div></Modal>}
  </>
}
