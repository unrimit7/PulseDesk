import { useId } from 'react'

// Original isometric line drawing of the local runtime; decorative, not telemetry.
export default function RuntimeArt() {
  const id = useId().replace(/:/g, '')
  return <svg className="runtime-art" viewBox="0 0 440 244" fill="none" aria-hidden="true">
    <defs>
      <pattern id={id+'dots'} width="12" height="12" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r=".8" fill="#69b7cf" opacity=".43"/>
      </pattern>
      <radialGradient id={id+'halo'}><stop stopColor="#0c819c" stopOpacity=".42"/>
        <stop offset="1" stopColor="#13617c" stopOpacity="0"/></radialGradient>
      <linearGradient id={id+'top'} x1=".15" y1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor="#2a98ad"/><stop offset=".6" stopColor="#12617a"/><stop offset="1" stopColor="#153848"/>
      </linearGradient>
      <linearGradient id={id+'front'}><stop stopColor="#18485d"/><stop offset=".52" stopColor="#238297"/>
        <stop offset="1" stopColor="#1c4558"/></linearGradient>
    </defs>
    <rect width="440" height="244" fill={`url(#${id}dots)`}/>
    <ellipse cx="229" cy="126" rx="192" ry="125" fill={`url(#${id}halo)`}/>
    <g stroke="#48a5b7" opacity=".58" strokeWidth=".9" strokeLinejoin="round">
      <path d="m141 119-45-23H62L27 77H3m149 35-63-32H59m73 50-22-11H62l-28 15H1m156 27-44 23H84l-51 27H1m167-46-26 14v20l-29 15H89m113-43-34 18v21l-17 9M306 107l47-24h23l23-12h39m-118 61 35-18h46l16-8h22m-119 44 33 18h26l40 21h21m-146-28 36 20v14l52 27h32m-136-47 33 18v21l32 18"/>
      {[ [27,77],[59,80],[34,134],[33,211],[89,214],[399,71],[417,106],[418,189],[411,222] ].map(([x,y])=>
        <circle key={x+','+y} cx={x} cy={y} r="2.4" fill="#0b242e"/>)}</g>
    <g strokeLinejoin="round">
      <path d="m100 142 125-65 123 65-124 66z" fill="#0a202c" stroke="#236374"/>
      <path d="m100 142 124 66 124-66v6l-124 66-124-66z" fill="#0e2c39" stroke="#215569"/>
      {Array.from({length:15},(_,i)=><g key={i} stroke="#50a0b8" opacity=".86" strokeWidth="1.6">
        <path d={`m${121+i*6.9} ${155+i*3.64} -7 4 m${128+i*6.9} ${151+i*3.64} -7 4`}/>
        <path d={`m${237+i*6.85} ${201-i*3.64} 7 4`}/></g>)}
      <path d="m116 124 108-57 109 57-109 58z" fill="#164655" stroke="#49b5c9"/>
      <path d="m116 124 108 58 109-58v8l-109 58-108-58z" fill={`url(#${id}front)`} stroke="#53a3b4"/>
      <path d="m125 110 99-53 100 53-100 53z" fill="#123c4d" stroke="#40c8de"/>
      <path d="m125 110 99 53 100-53v6l-100 53-99-53z" fill="#165165" stroke="#41a8bb"/>
      <path d="m130 93 94-50 95 50-95 51z" fill={`url(#${id}top)`} stroke="#75d7e4"/>
      <path d="m130 93 94 51 95-51v10l-95 51-94-51z" fill={`url(#${id}front)`} stroke="#73c5d3"/>
      <path d="m142 93 82-43 83 43-83 44z" stroke="#88e5ea" opacity=".35" strokeDasharray="3 3"/>
      <g transform="matrix(1.5,.8,-1.5,.8,224,69)" fill="#baf7f7">
        <path d="M0 0h13v13H0zM15 0h13v13H15zM0 15h13v13H0zM15 15h13v13H15z"/></g>
      <path d="m142 119 55 29m-69-13 55 29m92-19 34-18" stroke="#81e4eb" strokeWidth="2" opacity=".87"/>
    </g>
    <g stroke="#5792a4" strokeWidth=".8" opacity=".8"><path d="m271 66 37-28h58m-219 95-44 20H60"/>
      <circle cx="271" cy="66" r="2.5" fill="#73ecee"/><circle cx="147" cy="133" r="2.5" fill="#73ecee"/></g>
    <g fill="#7aacbb" fontFamily="var(--font-mono)" fontSize="7" letterSpacing="1"><text x="310" y="32">WIN / x64</text>
      <text x="53" y="167">LOCAL I/O</text></g>
  </svg>
}
