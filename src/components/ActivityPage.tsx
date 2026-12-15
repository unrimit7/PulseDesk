import { useState, useEffect } from 'react'
import { request } from '../lib/useWorkspace'
import type { Activity } from '../types'
import Icon from './Icon'
const verbs:Record<string,string>={terminate:'종료',pause:'일시 정지',resume:'재개',restart:'재시작'}
export default function ActivityPage({version}:{version:number}) {
  const [items,setItems]=useState<Activity[]>([])
  const [filter,setFilter]=useState('all')
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(true)
  useEffect(()=>{
    let active=true
    setLoading(true)
    request<{items:Activity[]}>('activity').then(r=>{if(active){setItems(r.items);setError('')}})
      .catch(()=>{if(active)setError('기록을 불러오지 못했습니다. 새로고침으로 다시 시도해 주세요.')})
      .finally(()=>{if(active)setLoading(false)})
    return()=>{active=false}
  },[version])
  const filtered=items.filter(a=>filter==='all'||a.mode===filter)
  return <section className="activity-panel"><div className="panel-heading"><h2><Icon name="history"/>프로세스 작업 기록
    <small className="count-badge">{filtered.length}</small></h2><select aria-label="기록 환경" value={filter} onChange={e=>setFilter(e.target.value)}>
      <option value="all">모든 환경</option><option value="demo">예시 환경</option><option value="live">실측 환경</option></select></div>
    {loading?<div className="empty-state"><Icon name="clock"/><h3>작업 기록을 불러오는 중입니다.</h3></div>:
      error?<div className="empty-state"><Icon name="alert"/><h3>{error}</h3></div>:
      !filtered.length?<div className="empty-state"><span className="empty-icon"><Icon name="history" size={30}/></span>
        <h3>아직 작업 기록이 없습니다</h3><p>프로세스 상세 화면에서 수행한 작업이 이곳에 기록됩니다.</p></div>:
      <div className="activity-table-wrap"><table className="activity-table"><thead><tr><th>작업 시각</th><th>프로세스</th><th>작업</th><th>환경</th><th>결과</th></tr></thead>
        <tbody>{filtered.map(a=><tr key={a.id}><td>{new Date(a.time*1000).toLocaleString('ko-KR',{hour12:false})}</td><td>{a.name}</td>
          <td>{verbs[a.action]||a.action}</td><td><span className="status-tag">{a.mode==='demo'?'예시':'실측'}</span></td>
          <td>{a.result==='success'?(a.mode==='live'?'요청 전달':'완료'):a.result==='blocked'?'보호됨':a.result==='pending'?'처리 중':a.result==='failed'?'실패':a.result}</td></tr>)}</tbody></table></div>}
    <div className="activity-foot"><Icon name="lock" size={13}/>작업 기록은 로컬 데이터베이스에 안전하게 보관됩니다.</div>
  </section>
}
