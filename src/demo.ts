import type { Dashboard, Process } from './types'
import examples from '../backend/examples.json'

export const demoProcesses:Process[] = examples as Process[]

// A fixed, labelled reference trace for the example workspace, never a measured trace.
const start = 1797316200
const peaks = [18,23,31,20,25,34,18,23,29,22,35,26,17,31,23,33,20,31,24,21]
export const demoHistory = Array.from({length: 361},(_,i) => {
  const peaksAt = [38, 96, 151, 217, 253, 289, 326]
  const burst = Math.max(...peaksAt.map(k => Math.max(0, 1 - Math.abs(i - k) / 4) * 34))
  const cpu = peaks[Math.floor(i / 7) % peaks.length] + burst
    + Math.sin(i * 2.1) * 2.5 + Math.sin(i * .73) * 4
  const step = Math.floor(i / 19) % 6
  const memory = 42 + step * 1.15 + Math.sin(i / 12) * 1.4 + (i > 270 ? 4.2 : 0)
  return {time: start + i*10, cpu: +cpu.toFixed(1), memory: +memory.toFixed(1)}
})
demoHistory[360] = {time:start+3600,cpu:24.8,memory:48.6}
export const demoDashboard: Dashboard = {
  processes:demoProcesses, history:demoHistory, cpu:24.8, memory:48.6,
  memoryUsed:7.78,memoryTotal:16,sampledAt:start+3600,platform:'Windows 11 · 예시 환경',
}
