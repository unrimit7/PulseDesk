import { Area, AreaChart, ResponsiveContainer, YAxis } from 'recharts'
import type { Dashboard, HistoryPoint } from '../types'
import Icon from './Icon'
export const color = (v:string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim()
function Sparkline({data, series, tone}:{data:HistoryPoint[];series:'cpu'|'memory';tone:string}) {
  const id = `spark-${series}`
  return <div className="sparkline" aria-hidden="true"><ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data.slice(-55)} margin={{left:0,right:1,top:4,bottom:0}}>
      <YAxis hide domain={['dataMin - 2','dataMax + 2']}/>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={tone} stopOpacity=".30"/>
        <stop offset="100%" stopColor={tone} stopOpacity="0"/>
      </linearGradient></defs>
      <Area dataKey={series} type={series === 'cpu' ? 'linear' : 'monotone'} stroke={tone} strokeWidth={1.7}
        fill={`url(#${id})`} isAnimationActive={false} />
    </AreaChart></ResponsiveContainer></div>
}
function StatLabel({label,icon,tone}:{label:string;icon:string;tone:string}) {
  return <div className="stat-label"><span className={`stat-icon ${tone}`}><Icon name={icon} size={16}/></span>{label}</div>
}
export default function Metrics({data,stale}:{data:Dashboard;stale:boolean}) {
  const { cpu,memory,memoryUsed,memoryTotal,processes,history } = data
  const delta = cpu - (history[history.length-2]?.cpu ?? cpu)
  const stable = cpu < 80 && memory < 85
  const count = processes.length
  const running = processes.filter(p=>p.status !== 'paused').length
  return <section className="metrics" aria-label="시스템 주요 지표">
    <article className="metric cpu-metric"><StatLabel label="CPU 사용률" icon="cpu" tone="cyan"/>
      <div className="metric-value">{cpu.toFixed(1)}<small>%</small></div>
      <Sparkline data={history} series="cpu" tone={color('--chart-1')}/>
      <div className="metric-foot"><span className={delta<=0?'green':'amber'}>
        <Icon name={delta<=0?'trend-down':'trend-up'} size={12}/> {Math.abs(delta).toFixed(1)}%p</span>
        <span>이전 측정 대비</span></div>
    </article>
    <article className="metric memory-metric"><StatLabel label="메모리 사용률" icon="memory" tone="amber"/>
      <div className="metric-value">{memory.toFixed(1)}<small>%</small></div>
      <Sparkline data={history} series="memory" tone={color('--chart-2')}/>
      <div className="metric-foot"><b>{memoryUsed.toFixed(1)} GB</b><span>/ {memoryTotal.toFixed(0)} GB 사용</span></div>
    </article>
    <article className="metric"><StatLabel label="전체 프로세스" icon="layers" tone="lavender"/>
      <div className="metric-value">{count}<small>개</small></div>
      <div className="process-art" aria-hidden="true"><i/><i/><i/></div>
      <div className="metric-foot"><i className="dot green"/><span>활성 {running}개</span>
        <span className="tiny-divider"/><span>일시 정지 {count-running}개</span></div>
    </article>
    <article className="metric system-metric"><StatLabel label="시스템 상태" icon="activity" tone="green"/>
      <div className={`health-value ${stale?'amber':stable?'green':'amber'}`}>{stale?'확인 필요':stable?'안정':'부하 높음'}</div>
      <div className="shield-art"><Icon name="shield" size={55}/></div>
      <div className="metric-foot"><i className={`dot ${stale||!stable?'amber':'green'}`}/>
        <span>{stale?'마지막 측정값':stable?'자원 사용량 정상 범위':'자원 사용량 확인 필요'}</span></div>
    </article>
  </section>
}
