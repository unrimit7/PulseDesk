import type { CSSProperties } from 'react'
const paths: Record<string, React.ReactNode> = {
  download: <><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></>,
  code: <><path d="m7 7-5 5 5 5m10-10 5 5-5 5m-4-14-3 18"/></>,
  archive: <><path d="M4 8h16v13H4zM3 3h18v5H3zm6 9h6"/></>,
  windows: <><path d="m2 5 8-1v7H2zm10-1.3L22 2v9H12zM2 13h8v7l-8-1zm10 0h10v9l-10-1.6z" fill="currentColor" stroke="none"/></>,
  book: <><path d="M12 6C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2Zm0 0v15"/></>,
  file: <><path d="M5 2h9l5 5v15H5zM14 2v6h5M8 13h8m-8 4h6"/></>,
  terminal: <><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m6 9 3 3-3 3m5 0h6"/></>,
  arrowUpRight: <path d="M5 19 19 5M6 5h13v13"/>,
  folder: <path d="M3 6h6l2 3h10v11H3z"/>,
  activity: <path d="M2 13h5l3-9 4 16 3-9 2 2h3" />,
  cpu: <><rect x="5" y="5" width="14" height="14" rx="3"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/></>,
  memory: <><rect x="2" y="6" width="20" height="11" rx="2"/><path d="M6 10v3m4-3v3m4-3v3m4-3v3M5 17v3m4-3v3m4-3v3m4-3v3"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/></>,
  list: <><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.5M3 12h.5M3 18h.5" strokeWidth="3"/></>,
  monitor: <><rect x="2.5" y="3.5" width="19" height="13" rx="2"/><path d="M12 17v4m-5 0h10"/></>,
  layers: <><path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/></>,
  box: <><path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10"/></>,
  shield: <><path d="m12 2 8 3v7c0 5-4.5 8.5-8 10-3.5-1.5-8-5-8-10V5l8-3Z"/><path d="m8.5 11.8 2.4 2.4 4.8-5"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></>,
  history: <><path d="M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l4 2"/></>,
  settings: <><path d="m9 3 .7-1h4.6l.7 3 2 .9 2.7-.9 2.3 4-2 2v2l2 2-2.3 4-2.7-.9-2 .9-.7 3H9.7L9 20l-2-.9-2.7.9L2 16l2-2v-3L2 9l2.3-4L7 6l2-1Z" transform="translate(1 1) scale(.91)"/><circle cx="12" cy="12" r="3"/></>,
  'chevron-down': <path d="m6 9 6 6 6-6"/>, 'chevron-right': <path d="m9 6 6 6-6 6"/>,
  'chevron-left': <path d="m15 6-6 6 6 6"/>, 'arrow-left': <path d="m10 5-7 7 7 7M3 12h18"/>,
  'arrow-right': <path d="m14 5 7 7-7 7M21 12H3"/>,
  refresh: <><path d="M20.5 8A8.5 8.5 0 0 0 6 5l-3 3m0-5v5h5M3.5 16A8.5 8.5 0 0 0 18 19l3-3m0 5v-5h-5"/></>,
  check: <path d="m4 12 5 5L20 6"/>, close: <path d="m6 6 12 12M18 6 6 18"/>,
  search: <><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></>,
  filter: <><path d="M3 6h18M6 12h12M9 18h6"/></>, sort: <><path d="M5 4v16m-3-3 3 3 3-3M11 6h10m-10 6h7m-7 6h4"/></>,
  user: <><circle cx="12" cy="7.5" r="3.5"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"/></>,
  leaf: <><path d="M4 17C0 6 12 3 21 3c0 12-5 18-13 16m-5 3L16 9"/></>,
  lock: <><rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v3"/></>,
  pause: <><path d="M8 5v14m8-14v14" strokeWidth="3"/></>, play: <path d="m6 3 15 9-15 9V3Z"/>,
  stop: <rect x="5" y="5" width="14" height="14" rx="2"/>,
  alert: <><path d="m12 3 10 18H2L12 3Zm0 6v5m0 3v.2"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.2"/></>,
  connection: <><path d="M8 4v4m8-4v4M6 8h12v3a6 6 0 0 1-12 0V8Zm6 9v4"/></>,
  panel: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></>,
  pie: <><path d="M10 3a9 9 0 1 0 11 11H10V3Z"/><path d="M14 2v8h8a9 9 0 0 0-8-8Z"/></>,
  dots: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  'trend-down': <path d="m2 6 7 7 4-4 9 9m-6 0h6v-6"/>,
  'trend-up': <path d="m2 18 7-7 4 4 9-9m-6 0h6v6"/>,
  chart: <><path d="M3 3v17h18M7 14l4-5 4 2 6-7"/></>,
  pulse: <path d="M2 13h5l3-9 4 16 3-9 2 2h3"/>,
  bell: <><path d="M4 17h16c-3-3-2-6-3-9a5 5 0 0 0-10 0c-1 3 0 6-3 9Zm6 3h4"/></>,
}
export default function Icon({name,size=18,className='',style}: {
  name:string; size?:number; className?:string; style?:CSSProperties
}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={style}>
    {paths[name] || paths.box}
  </svg>
}
export { Icon }
