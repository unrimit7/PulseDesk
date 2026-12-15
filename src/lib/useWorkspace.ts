import { useState, useEffect, useCallback, useRef } from 'react'
import { api } from './api'
import { demoDashboard, demoProcesses } from '../demo'
import type { Dashboard, Settings, Process, Mode } from '../types'
export async function request<T>(path:string,init?:RequestInit):Promise<T> {
  const r = await api(path, {...init, signal: init?.signal ?? AbortSignal.timeout(20000)})
  if (!r.ok) {
    let message = '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'
    try { const body = await r.json(); if(typeof body.detail==='string') message=body.detail } catch { /* No JSON response. */ }
    throw new Error(message)
  }
  return r.json() as Promise<T>
}
const defaults:Settings={interval:5,view:'list',sort:'default',mode:'demo'}
const empty:Dashboard={processes:[],history:[],cpu:0,memory:0,memoryUsed:0,memoryTotal:0,sampledAt:0,platform:''}
const hosted=location.pathname.includes('/v2/preview/') || !['localhost','127.0.0.1','[::1]'].includes(location.hostname)
function applyDemo(states:Record<string,string>):Dashboard {
  const processes = demoProcesses.filter(p=>states[p.pid]!=='terminated').map((p):Process=>{
    if(states[p.pid]==='paused') return {...p,status:'paused',cpu:0,actions:['resume','terminate','restart']}
    return p
  })
  return {...demoDashboard,processes}
}
export default function useWorkspace() {
  const [settings,setSettings]=useState<Settings>(defaults)
  const [data,setData]=useState<Dashboard>(empty)
  const [ready,setReady]=useState(false)
  const [localWindows,setLocalWindows]=useState(() =>
    document.querySelector('meta[name="pulsedesk-local"]')?.getAttribute('content') === 'windows')
  const [attempt,setAttempt]=useState(0)
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [lastMode,setLastMode]=useState<Mode>('demo')
  const generation=useRef(0)
  const currentMode=useRef<Mode>('demo')
  useEffect(()=>{
    let active=true
    setError('')
    async function start(){
      const runtime=await request<{localWindows:boolean}>('runtime')
      if(!active)return
      setLocalWindows(runtime.localWindows)
      const prefs=await request<Settings>('settings')
      if(!active)return
      const mode=runtime.localWindows?'live':hosted?'demo':prefs.mode
      currentMode.current=mode
      setSettings({...defaults,...prefs,mode});setLastMode(mode);setReady(true)
    }
    start().catch(()=>{if(active)setError('실행 환경을 확인하지 못했습니다. 서버를 다시 시작한 뒤 재시도하세요.')})
    return ()=>{active=false}
  },[attempt])
  const refresh=useCallback(async(manual=false)=>{
    if(!ready){setAttempt(v=>v+1);return}
    const id=++generation.current
    const mode=currentMode.current
    setLoading(true)
    try {
      const next=mode==='live' ? await request<Dashboard>('dashboard') :
        applyDemo((await request<{states:Record<string,string>}>('demo-state')).states)
      if(generation.current!==id)return
      setData(next);setLastMode(mode);setError('')
      if(manual)setNotice(mode==='demo'?'예시 환경의 상태를 갱신했습니다.':'최신 측정값으로 갱신했습니다.')
    } catch(e) {
      if(generation.current===id)setError(mode==='live'?
        `${e instanceof Error && !/fetch|timeout|network|signal/i.test(e.message) ? e.message : '로컬 서버에 연결할 수 없습니다.'} 실행 창이 열려 있는지 확인한 뒤 다시 시도하세요.`:
        '예시 상태를 불러올 수 없습니다. 저장소 연결을 확인해 주세요.')
    } finally {if(generation.current===id)setLoading(false)}
  },[ready])
  useEffect(()=>{
    if(!ready)return
    currentMode.current=settings.mode
    let active=true
    let timer:number|undefined
    const poll=async(initial=false)=>{
      if(initial||!document.hidden)await refresh()
      if(active&&settings.mode==='live')timer=window.setTimeout(()=>void poll(),settings.interval*1000)
    }
    void poll(true)
    return ()=>{active=false;window.clearTimeout(timer);generation.current++}
  },[ready,settings.mode,settings.interval,refresh])
  useEffect(()=>{
    if(!notice)return
    const t=window.setTimeout(()=>setNotice(''),3200)
    return ()=>window.clearTimeout(t)
  },[notice])
  const save=useCallback(async(patch:Partial<Settings>)=>{
    if((patch.mode==='demo'&&localWindows)||(patch.mode==='live'&&hosted))return false
    try {
      await request('settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(patch)})
      if(patch.mode && patch.mode!==currentMode.current){setData(empty);setLastMode(patch.mode)}
      setSettings(s=>({...s,...patch}));setError('')
      return true
    } catch {setError('설정을 저장하지 못했습니다. 연결을 확인한 뒤 다시 시도해 주세요.');return false}
  },[localWindows])
  const connect=async()=>{
    if(hosted)throw Error('미리보기에서는 내 PC에 연결할 수 없습니다. 다운로드 센터에서 소스판을 받으세요.')
    const next=await request<Dashboard>('dashboard')
    if(!Array.isArray(next.processes))throw Error('측정 정보를 확인하지 못했습니다.')
    if(!await save({mode:'live'}))throw Error('연결 설정을 저장하지 못했습니다.')
    generation.current++;currentMode.current='live';setData(next);setLastMode('live')
    setNotice('로컬 측정 환경에 연결했습니다.')
  }
  return {settings,data,ready,localWindows,hosted,loading,error,notice,lastMode,refresh,save,connect,setNotice}
}
