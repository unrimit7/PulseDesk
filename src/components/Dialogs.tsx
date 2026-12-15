import { useState } from 'react'
import Icon from './Icon'
import Modal from './Modal'
import type { Mode } from '../types'

export function ConnectionDialog({mode,onClose,onConnect,onDemo}:{
  mode:Mode;onClose:()=>void;onConnect:()=>Promise<void>;onDemo:()=>Promise<boolean>
}) {
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const connect=async()=>{
    setBusy(true);setError('')
    try {
      if(mode==='demo')await onConnect()
      else if(!await onDemo())throw Error('환경을 변경하지 못했습니다.')
      onClose()
    } catch(e){setError(e instanceof Error?e.message:'연결에 실패했습니다. 다시 시도해 주세요.')}
    finally{setBusy(false)}
  }
  return <Modal title="시스템 연결 관리" icon="connection" onClose={busy?()=>{}:onClose}>
    <div className="dialog-body"><div className="connection-info"><span className="device-large"><Icon name="monitor" size={28}/></span>
      <div><b>{mode==='demo'?'예시 워크스페이스':'백엔드 실행 환경'}</b><span><i className={`dot ${mode==='demo'?'amber':'green'}`}/>
        {mode==='demo'?'예시 데이터 표시 중':'실제 측정값 표시 중'}</span></div></div>
      <h3>{mode==='demo'?'실제 시스템의 프로세스를 조회합니다.':'예시 환경으로 전환할까요?'}</h3>
      <p>{mode==='demo'?'연결하면 백엔드가 실행되는 컴퓨터의 CPU·메모리 사용량과 프로세스 목록을 가져옵니다. 미리보기에서는 사용자 PC가 아닌 실행 서버의 정보를 조회합니다.':
        '실시간 갱신을 멈추고 준비된 예시 데이터를 표시합니다. 저장된 측정 이력과 작업 기록은 유지됩니다.'}</p>
      <div className="info-note"><Icon name="shield" size={17}/><span>실제 프로세스 제어는 같은 컴퓨터의 로컬 세션에서 안전성이 확인된 앱에만 허용됩니다.</span></div>
      {error&&<p className="inline-error" role="alert">{error}</p>}
    </div><div className="dialog-actions"><button className="btn" disabled={busy} onClick={onClose}>취소</button>
      <button className="btn primary" disabled={busy} onClick={connect}><Icon name="connection" size={15}/>
        {busy?'환경을 전환하는 중…':mode==='demo'?'측정 환경에 연결':'예시 환경으로 전환'}</button></div>
  </Modal>
}
export function GuideDialog({onClose}:{onClose:()=>void}) {
  const guide=[['shield','cyan','시스템 필수','운영체제의 안정적인 실행에 필요한 항목입니다. 종료와 일시 정지를 허용하지 않습니다.'],
    ['user','amber','사용자 선택','사용 중인 앱과 그 보조 프로세스입니다. 작업을 저장한 뒤 필요한 경우 중지할 수 있습니다.'],
    ['leaf','green','비활성 권장','역할과 비활성 상태가 확인된 보조 서비스입니다. 관련 기능을 사용하지 않을 때만 중지를 권장합니다.'],
    ['lock','lavender','확인 필요','역할이나 소유권을 확인할 수 없는 항목입니다. 안전을 위해 제어가 잠겨 있습니다.']]
  return <Modal title="중요도 분류 기준" icon="shield" onClose={onClose}><div className="dialog-body guide-body">
    <p>프로세스의 역할과 보호 정책을 기준으로 분류합니다. 자원 사용량이 높다는 이유만으로 종료를 권장하지 않습니다.</p>
    {guide.map(([icon,tone,title,desc])=><div className="guide-item" key={title}><span className={`stat-icon ${tone}`}><Icon name={icon}/></span>
      <div><h3>{title}</h3><p>{desc}</p></div></div>)}
  </div><div className="dialog-actions"><button onClick={onClose} className="btn primary">확인</button></div></Modal>
}
