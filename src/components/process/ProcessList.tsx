import { useState, useMemo } from 'react'
import { type Process, type View, type Sort, type Mode, importanceLabels } from '../../types'
import Icon from '../Icon'
import ProcessLogo from './Logos'
import './process.css'

export const categoryText = {system:'시스템', app:'앱', background:'백그라운드'}
export const memValue = (mb:number) => mb>=1024?`${(mb/1024).toFixed(2)} GB`:`${mb.toFixed(1)} MB`
export function ImportanceBadge({p}:{p:Process}) {
  const symbols={essential:'shield',optional:'user',idle:'leaf',unknown:'lock'}
  return <span className={`pc-imp is-${p.importance}`}><Icon name={symbols[p.importance]} size={12}/>
    {importanceLabels[p.importance]}</span>
}
export function ProcessStatus({p}:{p:Process}) {
  return <span className={`pc-status is-${p.status}`}><i className="dot"/>
    {p.status==='running'?'실행 중':p.status==='paused'?'일시 정지':'대기 중'}</span>
}
function NameCell({p}:{p:Process}) {
  return <div className="pc-name-cell"><ProcessLogo logo={p.logo} size={34}/>
    <div className="pc-name-text"><b className="pc-name">{p.name}</b><small className="pc-pid">PID {p.pid}</small></div></div>
}
type Props={items:Process[];mode:Mode;view:View;sort:Sort;onView:(v:View)=>void;onSort:(s:Sort)=>void;
  onSelect:(p:Process)=>void;category:string}
export default function ProcessList({items,view,sort,onView,onSort,onSelect}:Props) {
  const [query,setQuery]=useState('')
  const [imp,setImp]=useState('all')
  const [page,setPage]=useState(0)
  const filtered=useMemo(()=>{
    const q=query.trim().toLocaleLowerCase().replace(/^pid\s*/,'')
    const next=items.filter(p=>(p.name.toLocaleLowerCase().includes(q)||String(p.pid).includes(q))&&
      (imp==='all'||p.importance===imp))
    if(sort==='name')next.sort((a,b)=>a.name.localeCompare(b.name,'ko'))
    if(sort==='cpu'||sort==='memory')next.sort((a,b)=>b[sort]-a[sort]||a.pid-b.pid)
    return next
  },[items,sort,query,imp])
  const pages=Math.max(1,Math.ceil(filtered.length/8))
  const current=Math.min(page,pages-1)
  const rows=filtered.slice(current*8,current*8+8)
  const peak=Math.max(1,...items.map(p=>p.cpu))
  return <section className="pc-panel" aria-labelledby="process-list-title">
    <div className="pc-head"><h2 id="process-list-title">프로세스 목록</h2><span className="pc-count">{filtered.length}</span>
      <div className="pc-view-toggle">{(['list','grid']as const).map(v=><button key={v} aria-label={v==='list'?'리스트 보기':'카드 보기'}
        title={v==='list'?'리스트 보기':'카드 보기'} aria-pressed={view===v} onClick={()=>onView(v)}><Icon name={v} size={15}/></button>)}</div></div>
    <div className="pc-toolbar"><label className="pc-search"><Icon name="search" size={15}/>
      <input aria-label="프로세스 이름 또는 PID 검색" placeholder="프로세스 이름 또는 PID 검색" value={query}
        onChange={e=>{setQuery(e.target.value);setPage(0)}}/>
      {query&&<button aria-label="검색어 지우기" onClick={()=>{setQuery('');setPage(0)}}><Icon name="close" size={13}/></button>}</label>
      <div className="pc-filters"><label className="pc-select"><Icon name="filter" size={14}/>
        <select aria-label="중요도 필터" value={imp} onChange={e=>{setImp(e.target.value);setPage(0)}}>
          <option value="all">모든 중요도</option>{Object.entries(importanceLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}
        </select><Icon name="chevron-down" size={11}/></label>
        <label className="pc-select"><Icon name="sort" size={14}/><select aria-label="정렬 순서" value={sort}
          onChange={e=>{onSort(e.target.value as Sort);setPage(0)}}><option value="default">기본순</option>
          <option value="name">이름순</option><option value="cpu">CPU 사용률순</option><option value="memory">메모리 사용량순</option>
        </select><Icon name="chevron-down" size={11}/></label></div></div>
    {!rows.length?<div className="pc-empty"><Icon name="search" size={25}/><h3>표시할 프로세스가 없습니다</h3>
      <p>{query||imp!=='all'?'검색어 또는 중요도 필터를 변경해 보세요.':'이 카테고리에 해당하는 프로세스가 없습니다.'}</p>
      {(query||imp!=='all')&&<button className="btn" onClick={()=>{setQuery('');setImp('all');setPage(0)}}>필터 초기화</button>}
    </div>:view==='list'?<div className="pc-table-wrap"><table className="pc-table"><thead><tr>
      <th>프로세스 이름</th><th>카테고리</th><th>CPU</th><th>메모리</th><th>중요도</th><th>상태</th><th><span className="visually-hidden">상세 보기</span></th>
    </tr></thead><tbody>{rows.map(p=><tr key={`${p.pid}-${p.started}`} onClick={()=>onSelect(p)}>
      <td><button className="pc-row-button" aria-label={`${p.name} 상세 보기`} onClick={e=>{e.stopPropagation();onSelect(p)}}><NameCell p={p}/></button></td>
      <td><span className="pc-category">{categoryText[p.category]}</span></td><td><div className="pc-cpu-cell"><b>{p.cpu.toFixed(1)}<small>%</small></b>
        <span className="pc-bar" title="목록에서 가장 높은 CPU 사용률과 비교"><i style={{width:`${p.cpu/peak*100}%`}}/></span></div></td>
      <td className="pc-num">{memValue(p.memory).split(' ')[0]} <small>{memValue(p.memory).split(' ')[1]}</small></td>
      <td><ImportanceBadge p={p}/></td><td><ProcessStatus p={p}/></td><td><Icon className="pc-chevron" name="chevron-right" size={14}/></td>
    </tr>)}</tbody></table></div>:<div className="pc-grid">{rows.map(p=><button className="pc-card" key={p.pid} onClick={()=>onSelect(p)}>
      <div className="pc-card-top"><NameCell p={p}/><Icon name="chevron-right" size={13}/></div>
      <div className="pc-card-metrics"><span><Icon name="cpu" size={13}/>CPU <b>{p.cpu.toFixed(1)}%</b></span>
        <span><Icon name="memory" size={13}/>메모리 <b>{memValue(p.memory)}</b></span></div>
      <div className="pc-card-bottom"><ImportanceBadge p={p}/><ProcessStatus p={p}/></div></button>)}</div>}
    <div className="pc-foot"><span>총 <b>{filtered.length}</b>개 중 {rows.length?current*8+1:0}–{current*8+rows.length}개 표시</span>
      <div className="pc-pager"><button aria-label="이전 페이지" disabled={!current} onClick={()=>setPage(current-1)}><Icon name="chevron-left" size={13}/></button>
        <span>{current+1} <i>/</i> {pages}</span><button aria-label="다음 페이지" disabled={current>=pages-1}
          onClick={()=>setPage(current+1)}><Icon name="chevron-right" size={13}/></button></div></div>
  </section>
}
