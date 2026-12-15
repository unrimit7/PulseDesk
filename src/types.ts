export type Category = 'system' | 'app' | 'background'
export type Importance = 'essential' | 'optional' | 'idle' | 'unknown'
export type Mode = 'demo' | 'live'
export type Sort = 'default' | 'name' | 'cpu' | 'memory'
export type View = 'list' | 'grid'
export interface Process {
  pid: number
  started: number
  name: string
  category: Category
  importance: Importance
  cpu: number
  memory: number
  status: 'running' | 'paused' | 'sleeping'
  reason: string
  actions: string[]
  logo: string
}
export interface HistoryPoint { time: number; cpu: number; memory: number }
export interface Dashboard {
  excludedProcesses?: number
  processes: Process[]
  history: HistoryPoint[]
  cpu: number
  memory: number
  memoryUsed: number
  memoryTotal: number
  sampledAt: number
  platform: string
}
export interface Settings { interval: 2 | 5 | 10; view: View; sort: Sort; mode: Mode }
export interface Activity { id: number; time: number; name: string; action: string; result: string; mode: Mode }
export const categoryLabels = { all: '전체 프로세스', system: '시스템', app: '애플리케이션', background: '백그라운드' }
export const importanceLabels = { essential: '시스템 필수', optional: '사용자 선택', idle: '비활성 권장', unknown: '확인 필요' }
