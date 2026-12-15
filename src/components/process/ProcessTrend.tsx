import { useState, useEffect } from 'react'
import { LineChart, Line, ResponsiveContainer, YAxis, XAxis, CartesianGrid, Tooltip } from 'recharts'
import type { Process, Mode, HistoryPoint } from '../../types'
import { request } from '../../lib/useWorkspace'
import { demoDashboard } from '../../demo'
import { color } from '../Metrics'
import Icon from '../Icon'
export default function ProcessTrend({p,mode}:{p:Process;mode:Mode}) {
  const [history,setHistory]=useState<HistoryPoint[]>([])
  const [error,setError]=useState(false)
  const [resource,setResource]=useState<'cpu'|'memory'>('cpu')
  useEffect(()=>{
    let active=true
    if(mode==='demo'){
      const trace=demoDashboard.history.slice(-61).map((h,i)=>({time:h.time,
        cpu:p.status==='paused'?0:+(p.cpu*(h.cpu/24.8)).toFixed(2),memory:+(p.memory*(h.memory/48.6)).toFixed(2)}))
      setHistory(trace);setError(false);return
    }
    const get=()=>request<{history:HistoryPoint[]}>(`processes/${p.pid}/history?started=${p.started}`)
      .then(r=>{if(active){setHistory(r.history);setError(false)}}).catch(()=>{if(active)setError(true)})
    void get()
    const id=window.setInterval(get,5000)
    return ()=>{active=false;window.clearInterval(id)}
  },[p.pid,p.started,p.status,p.cpu,p.memory,mode])
  const tone=color(resource==='cpu'?'--chart-1':'--chart-2')
  const unit=resource==='cpu'?'%':'MB'
  const time=(t:number)=>new Date(t*1000).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false})
  return <section className="detail-section"><div className="panel-heading"><h3>자원 사용 추이</h3>
    <div className="range-options">{(['cpu','memory']as const).map(k=><button key={k} aria-pressed={k===resource}
      onClick={()=>setResource(k)}>{k==='cpu'?'CPU':'메모리'}</button>)}</div></div>
    <div className="detail-plot-info"><span>{mode==='demo'?'예시 그래프':'실제 관측값'}</span><span>{unit}</span></div>
    {error?<p className="detail-note">측정 이력을 가져오지 못했습니다. 연결을 확인해 주세요.</p>:
      !history.length?<p className="detail-note">첫 측정값을 기다리고 있습니다.</p>:
      <div className="detail-plot"><ResponsiveContainer width="100%" height="100%"><LineChart data={history} margin={{left:-16,right:8,top:5,bottom:0}}>
        <CartesianGrid vertical={false} stroke={color('--color-border')} strokeDasharray="3 4"/>
        <XAxis dataKey="time" tickFormatter={time} minTickGap={35} axisLine={false} tickLine={false}
          tick={{fontSize:9,fill:color('--color-muted')}}/>
        <YAxis tick={{fontSize:9,fill:color('--color-muted')}} tickCount={4} tickLine={false} axisLine={false}/>
        <Tooltip labelFormatter={n=>time(Number(n))} formatter={v=>[`${v} ${unit}`,resource==='cpu'?'CPU':'메모리']}
          contentStyle={{background:color('--color-surface-2'),border:`1px solid ${color('--color-border')}`,fontSize:11,borderRadius:5}}/>
        <Line dataKey={resource} type="linear" strokeWidth={2} stroke={tone} dot={history.length===1} isAnimationActive={false}/>
      </LineChart></ResponsiveContainer></div>}
  </section>
}
