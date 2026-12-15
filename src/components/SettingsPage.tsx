import { useState } from 'react'
import type { Settings, Dashboard, View } from '../types'
import Icon from './Icon'
export default function SettingsPage({settings,data,onSave,onConnect,connectionLabel}:{settings:Settings;data:Dashboard;
  onSave:(s:Partial<Settings>)=>Promise<boolean>;onConnect:()=>void;connectionLabel:string
}) {
  const [saving,setSaving]=useState(false)
  const update=async(p:Partial<Settings>)=>{setSaving(true);await onSave(p);setSaving(false)}
  return <div className="settings-stack">
    <section className="settings-panel"><h2><Icon name="connection"/>측정 환경</h2>
      <div className="setting-row"><div><h3>연결된 시스템</h3><p>{settings.mode==='demo'?'예시 워크스페이스 · Windows 11':
        `${data.platform || '로컬 시스템'} · 백엔드가 실행되는 환경`}</p></div><button className="btn" onClick={onConnect}>{connectionLabel}<Icon name="chevron-right" size={14}/></button></div>
      <div className="setting-row"><div><h3>자동 갱신 간격</h3><p>실측 환경에서 사용량을 새로 가져오는 간격입니다.</p></div>
        <div className="options">{([2,5,10]as const).map(n=><button key={n} disabled={saving} aria-pressed={settings.interval===n}
          onClick={()=>update({interval:n})}>{n}초</button>)}</div></div>
    </section>
    <section className="settings-panel"><h2><Icon name="panel"/>화면 설정</h2>
      <div className="setting-row"><div><h3>프로세스 보기</h3><p>저장된 보기 방식은 다음 방문에도 유지됩니다.</p></div>
        <div className="options">{(['list','grid']as View[]).map(v=><button key={v} disabled={saving} aria-pressed={settings.view===v}
          onClick={()=>update({view:v})}><Icon name={v} size={14}/>{v==='list'?'리스트':'카드'}</button>)}</div></div>
      <div className="setting-row"><div><h3>기본 정렬</h3><p>프로세스 목록에 적용할 정렬 순서입니다.</p></div>
        <select aria-label="기본 정렬" disabled={saving} value={settings.sort} onChange={e=>update({sort:e.target.value as Settings['sort']})}>
          <option value="default">기본순</option><option value="name">이름순</option><option value="cpu">CPU 사용률순</option>
          <option value="memory">메모리 사용량순</option></select></div>
    </section>
    <section className="settings-panel"><h2><Icon name="shield"/>보호 및 저장</h2><div className="setting-row">
      <div><h3>필수 프로세스 보호</h3><p>시스템·보안 구성요소와 대시보드 자체의 제어를 차단합니다.</p></div><span className="status-tag green"><i className="dot"/>항상 활성</span></div>
      <div className="setting-row"><div><h3>로컬 데이터 보관</h3><p>측정값, 작업 기록, 보기 설정을 로컬 SQLite 저장소에 보관합니다.</p></div>
        <Icon name="lock" size={17}/></div></section>
  </div>
}
