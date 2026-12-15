// Locally drawn brand marks for the process list. Pure SVG, no external assets.
const TILE: Record<string, string> = {
  chrome: '22,163,74',
  windows: '0,164,239',
  code: '76,194,255',
  explorer: '246,196,69',
  figma: '162,89,255',
  spotify: '30,185,84',
  discord: '88,101,242',
  adobe: '250,15,0',
  slack: '54,197,240',
  edge: '56,189,248',
  shield: '59,130,246',
  service: '148,163,184',
  cloud: '96,165,250',
  steam: '102,192,249',
}
function mark(key: string) {
  switch (key) {
    case 'chrome':
      return (
        <g>
          <circle cx="16" cy="16" r="10" fill="none" stroke="#ea4335" strokeWidth="4" strokeDasharray="20.9 41.9" transform="rotate(-90 16 16)" />
          <circle cx="16" cy="16" r="10" fill="none" stroke="#34a853" strokeWidth="4" strokeDasharray="20.9 41.9" transform="rotate(30 16 16)" />
          <circle cx="16" cy="16" r="10" fill="none" stroke="#fbbc05" strokeWidth="4" strokeDasharray="20.9 41.9" transform="rotate(150 16 16)" />
          <circle cx="16" cy="16" r="6" fill="#4285f4" stroke="#ffffff" strokeWidth="2" />
        </g>
      )
    case 'windows':
      return (
        <g>
          <rect x="5" y="5" width="10" height="10" fill="#f25022" />
          <rect x="17" y="5" width="10" height="10" fill="#7fba00" />
          <rect x="5" y="17" width="10" height="10" fill="#00a4ef" />
          <rect x="17" y="17" width="10" height="10" fill="#ffb900" />
        </g>
      )
    case 'code':
      return (
        <g fill="#24a6ed"><path d="m24.1 3.8 5.9 2.9v18.6l-5.9 2.9L12.2 18l-6.3 4.7-3-1.5v-10l3-1.7 6.3 4.6L24.1 3.8ZM6.8 13.3v5.4l3.6-2.7-3.6-2.7Zm7.4 2.7 9.7 7.2V8.9L14.2 16Z"/></g>
      )
    case 'explorer':
      return (
        <g>
          <path d="M4 9 h8 l2.5 3 H28 a1.5 1.5 0 0 1 1.5 1.5 V24 a1.5 1.5 0 0 1 -1.5 1.5 H5.5 A1.5 1.5 0 0 1 4 24 Z" fill="#f6c445" />
          <path d="M4 15 h25.5 v3 H4 Z" fill="#d9a325" opacity="0.55" />
        </g>
      )
    case 'figma':
      return (
        <g>
          <circle cx="11.5" cy="9.5" r="4.5" fill="#f24e1e" />
          <circle cx="20.5" cy="9.5" r="4.5" fill="#ff7262" />
          <rect x="7" y="14" width="9" height="9" rx="4.5" fill="#a259ff" />
          <circle cx="20.5" cy="18.5" r="4.5" fill="#1abcfe" />
          <rect x="7" y="23" width="9" height="4.5" rx="2.25" fill="#0acf83" />
        </g>
      )
    case 'spotify':
      return (
        <g>
          <circle cx="16" cy="16" r="12" fill="#1db954" />
          <g fill="none" stroke="#0b1210" strokeWidth="2.3" strokeLinecap="round">
            <path d="M10 12.5 c4 -1.4 9.5 -1 13 0.8" />
            <path d="M10.5 16.5 c4.4 -1.1 9 -0.7 12 1" />
            <path d="M11 20.2 c3.6 -0.8 7.2 -0.5 9.6 0.9" />
          </g>
        </g>
      )
    case 'discord':
      return (
        <g>
          <rect x="4" y="9" width="24" height="15" rx="6.5" fill="#5865f2" />
          <ellipse cx="11.5" cy="16.5" rx="2.3" ry="3" fill="#0d1220" />
          <ellipse cx="20.5" cy="16.5" rx="2.3" ry="3" fill="#0d1220" />
          <path d="M8 24 l2.2 -3.6 M24 24 l-2.2 -3.6" stroke="#5865f2" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )
    case 'adobe':
      return (
        <g>
          <rect x="3" y="3" width="26" height="26" rx="4" fill="#fa0f00" />
          <path d="M11.5 23 L16 9 L20.5 23 L17.6 23 L16 17.4 L14.4 23 Z" fill="#ffffff" />
        </g>
      )
    case 'slack':
      return (
        <g>
          <rect x="7" y="5" width="4.5" height="10" rx="2.25" fill="#36c5f0" />
          <rect x="7" y="17" width="4.5" height="10" rx="2.25" fill="#2eb67d" />
          <rect x="20.5" y="5" width="4.5" height="10" rx="2.25" fill="#ecb22e" />
          <rect x="20.5" y="17" width="4.5" height="10" rx="2.25" fill="#e01e5a" />
          <rect x="10" y="9" width="12" height="4" rx="2" fill="#36c5f0" opacity="0.9" />
          <rect x="10" y="19" width="12" height="4" rx="2" fill="#2eb67d" opacity="0.9" />
        </g>
      )
    case 'edge':
      return (
        <g fill="none" strokeLinecap="round">
          <circle cx="16" cy="16" r="11" stroke="#38bdf8" strokeWidth="3.4" strokeDasharray="30 39" transform="rotate(115 16 16)" />
          <circle cx="16" cy="16" r="6.5" stroke="#34d399" strokeWidth="3" strokeDasharray="16 25" transform="rotate(-40 16 16)" />
          <circle cx="16" cy="16" r="2" fill="#7dd3fc" stroke="none" />
        </g>
      )
    case 'shield':
      return (
        <g>
          <path d="M16 4 L27 8 V16 c0 6.5 -4.6 10.4 -11 12 C9.6 26.4 5 22.5 5 16 V8 Z" fill="#3b82f6" />
          <path d="M11.5 16.2 l3.1 3.2 l6 -6.6" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )
    case 'service':
      return (
        <g stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round">
          <circle cx="16" cy="16" r="6.5" fill="none" />
          <path d="M16 4.5 V8 M16 24 V27.5 M4.5 16 H8 M24 16 H27.5 M8 8 l2.4 2.4 M21.6 21.6 L24 24 M24 8 l-2.4 2.4 M10.4 21.6 L8 24" />
          <circle cx="16" cy="16" r="2.2" fill="#7dd3fc" stroke="none" />
        </g>
      )
    case 'cloud':
      return (
        <g>
          <path d="M10 24 a5.5 5.5 0 0 1 -0.6 -10.96 A7.5 7.5 0 0 1 24 13.7 A4.8 4.8 0 0 1 23.6 24 Z" fill="#60a5fa" />
          <path d="M13 18.5 h6 M15 21.5 h6" stroke="#0b1420" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
        </g>
      )
    case 'steam':
      return (
        <g>
          <circle cx="14" cy="19" r="9" fill="#1b2838" stroke="#66c0f9" strokeWidth="2" />
          <rect x="15" y="8.5" width="3.4" height="8" rx="1.6" fill="#66c0f9" />
          <ellipse cx="23" cy="9" rx="4.6" ry="3.2" fill="#66c0f9" />
          <circle cx="14" cy="19" r="3" fill="#66c0f9" opacity="0.9" />
        </g>
      )
    default:
      return (
        <g fill="none" stroke="#7dd3fc" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M16 5 L26 10 V22 L16 27 L6 22 V10 Z" />
          <path d="M6 10 L16 15 L26 10 M16 15 V27" />
        </g>
      )
  }
}
export function ProcessLogo({ logo, size = 30 }: { logo: string; size?: number }) {
  const rgb = TILE[logo] ?? '125,211,252'
  return (
    <span
      className="pc-logo-tile"
      style={{ width: size, height: size, background: `rgba(${rgb},0.14)`, borderColor: `rgba(${rgb},0.32)` }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" width={size - 8} height={size - 8} role="presentation">
        {mark(logo)}
      </svg>
    </span>
  )
}
export default ProcessLogo
