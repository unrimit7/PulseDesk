import { useMemo, useState } from 'react'
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from 'recharts'
import { importanceLabels, type Dashboard, type Importance } from '../types'
import Icon from './Icon'
import { color } from './Metrics'
const keys: Importance[] = ['essential','optional','idle','unknown']
const tones = ['--chart-1','--chart-2','--chart-3','--chart-5']
const hm = (t:number) => new Date(t*1000).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false})
export default function Charts({data,onGuide}:{data:Dashboard;onGuide:()=>void}) {
  const [minutes,setMinutes] = useState(30)
  const history = useMemo(()=> {
    const end = data.history[data.history.length-1]?.time ?? data.sampledAt
    return data.history.filter(p=>p.time >= end-minutes*60)
  },[data.history,data.sampledAt,minutes])
  const dist = keys.map((key,i)=>({key, name:importanceLabels[key],value:data.processes.filter(p=>p.importance===key).length,
    fill:color(tones[i])})).filter(r=>r.value>0)
  const text = color('--color-muted')
  const c1 = color('--chart-1'), c2 = color('--chart-2')
  const end = history[history.length-1]?.time ?? data.sampledAt
  const scaleMax = Math.max(25, Math.min(100, Math.ceil(Math.max(1,...history.map(p=>Math.max(p.cpu,p.memory))) / 25) * 25))
  const ticks = Array.from({length:7},(_,i)=>end-minutes*60+(minutes*60*i/6))
  return <section className="charts-row" aria-label="시스템 시각화">
    <article className="chart-panel trend-panel">
      <div className="panel-heading"><h2><Icon name="activity" size={19}/>리소스 사용 추이</h2>
        <div className="range-options" aria-label="그래프 시간 범위">{[10,30,60].map(m=>
          <button key={m} aria-pressed={minutes===m} onClick={()=>setMinutes(m)}>{m===60?'1시간':`${m}분`}</button>)}</div>
      </div>
      <div className="chart-legend"><span><i style={{background:c1}}/>CPU</span>
        <span><i style={{background:c2}}/>메모리</span><small>사용률 (%)</small></div>
      <div className="resource-chart" role="img" aria-label={`최근 ${minutes}분 CPU 및 메모리 사용률 그래프`}>
        <ResponsiveContainer width="100%" height="100%"><AreaChart data={history} margin={{top:4,right:7,left:1,bottom:0}}>
          <defs>{[[c1,'c'],[c2,'m']].map(([c,id])=><linearGradient key={id} id={`area-${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={c} stopOpacity={id==='c'?.23:.10}/>
            <stop offset="100%" stopColor={c} stopOpacity="0.015"/></linearGradient>)}</defs>
          <CartesianGrid stroke={color('--color-border')} strokeOpacity=".85" strokeDasharray="3 5" vertical={false}/>
          <XAxis dataKey="time" type="number" domain={[end-minutes*60,end]} ticks={ticks} tickFormatter={hm}
            axisLine={false} tickLine={false} tickMargin={9} tick={{fill:text,fontSize:10}} minTickGap={18}/>
          <YAxis width={30} domain={[0,scaleMax]} ticks={[0,25,50,75,100].filter(v=>v<=scaleMax)} axisLine={false} tickLine={false}
            tick={{fill:text,fontSize:10}} tickMargin={8}/>
          <Tooltip labelFormatter={t=>hm(Number(t))} formatter={(v,n)=>[`${Number(v).toFixed(1)}%`,n]}
            contentStyle={{background:color('--color-surface-2'),border:`1px solid ${color('--color-border-strong')}`,
              borderRadius:6,fontSize:12}} cursor={{stroke:text,strokeDasharray:'3 4'}}/>
          <Area type="linear" dataKey="memory" name="메모리" stroke={c2} strokeWidth={2.1} fill="url(#area-m)"
            dot={history.length===1} isAnimationActive={false}/>
          <Area type="linear" dataKey="cpu" name="CPU" stroke={c1} strokeWidth={2} fill="url(#area-c)"
            dot={history.length===1} isAnimationActive={false}/>
        </AreaChart></ResponsiveContainer>
      </div>
    </article>
    <article className="chart-panel distribution-panel">
      <div className="panel-heading"><h2><Icon name="pie" size={17}/>중요도 분포</h2>
        <span className="small-label">프로세스 기준</span></div>
      <div className="distribution-body"><div className="donut-wrap">
        <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={dist} dataKey="value" nameKey="name"
          cx="50%" cy="50%" outerRadius="95%" innerRadius="75%" isAnimationActive={false} startAngle={90} endAngle={-270}
          paddingAngle={2} stroke="none">{dist.map(d=><Cell key={d.key} fill={d.fill}/>)}</Pie></PieChart></ResponsiveContainer>
        <div className="donut-center"><strong>{data.processes.length}</strong><span>전체 프로세스</span></div>
      </div>
      <div className="dist-legend">{dist.map(d=><div key={d.key}><i style={{background:d.fill}}/>
        <span>{d.name}</span><b>{d.value}<small>개</small></b></div>)}</div></div>
      <button className="guide-link" onClick={onGuide}><span><Icon name="info" size={13}/>중요도 분류 기준</span>
        <Icon name="chevron-right" size={14}/></button>
    </article>
  </section>
}
