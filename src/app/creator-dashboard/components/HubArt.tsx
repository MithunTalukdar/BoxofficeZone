// Decorative accents. The live numbers and accessible labels are in DashboardPanel.
export function MetricArt({ index }: { index: number }) {
  return (
    <svg className="metric-art" aria-hidden="true" viewBox="0 0 50 40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      {index === 0 && <path d="M1 31C11 32 13 13 22 21S33 27 46 7M40 9l6-2-1 6" />}
      {index === 1 && <>
        <circle cx="26" cy="20" r="16" opacity=".35" strokeWidth="3"/>
        <circle cx="26" cy="20" r="16" strokeWidth="3" strokeDasharray="77 24" transform="rotate(-90 26 20)"/>
        <circle cx="26" cy="20" r="11" strokeDasharray="39 31" transform="rotate(-85 26 20)"/>
      </>}
      {index === 2 && [4,10,21,13,8,24,31,18,26,13,21,10,5].map((h,i) =>
        <path key={i} d={`M${3+i*3.6} ${20-h/2}v${h}`}/>)}
      {index === 3 && <>
        {[5,10,16,11,16,20,28].map((h,i) => <path key={i} strokeWidth="4" opacity=".17" d={`M${6+i*6} 35v-${h}`}/>)}
        <path d="M2 30l14-14 9 7L44 6m-6 1 6-1-1 6"/>
        <path d="M1 36h44" opacity=".4" strokeWidth="1"/>
      </>}
    </svg>
  );
}

export function SummaryArt() {
  return (
    <svg aria-hidden="true" className="summary-art" viewBox="0 0 200 50" fill="none">
      <defs>
        <linearGradient id="pulse-fill" x2="0" y2="1"><stop stopColor="#be88fc" stopOpacity=".55"/><stop offset="1" stopColor="#754aff" stopOpacity="0"/></linearGradient>
        <linearGradient id="pulse-bar" x2="0" y2="1"><stop stopColor="#50e6ee"/><stop offset="1" stopColor="#8a61ef"/></linearGradient>
      </defs>
      {[0,20,40,60,80,100,120].map(x=><path key={x} d={`M${x} 2v46`} stroke="#96abd8" opacity=".17"/>)}
      <path d="M0 39C19 29 17 24 31 33S50-1 65 9 76 28 93 24 103 18 120 23V50H0Z" fill="url(#pulse-fill)"/>
      <path d="M0 39C19 29 17 24 31 33S50-1 65 9 76 28 93 24 103 18 120 23" stroke="#cf90ff" strokeWidth="1.5"/>
      <path d="M0 45C22 27 31 54 45 36S61 25 73 33 87 35 100 15 115 8 120 4" stroke="#57dced" strokeWidth="1.6"/>
      {[8,15,9,23,16,25,18,11,28].map((h,i)=><rect key={i} x={139+i*6.6} y={47-h} width="4" height={h} fill="url(#pulse-bar)" opacity=".85"/>)}
      <path d="M139 19c15 0 15-18 27-7s11 9 31-10l-6 1m6-1-1 6" stroke="#6de7ec" />
    </svg>
  );
}

export function GlobeArt() {
  return (
    <svg className="hub-globe" viewBox="0 0 370 302" aria-hidden="true" fill="none">
      <defs>
        <radialGradient id="planet" cx=".51" cy=".6" r=".61">
          <stop stopColor="#0e182f"/><stop offset=".68" stopColor="#16365b"/>
          <stop offset=".92" stopColor="#216485"/><stop offset="1" stopColor="#80e8ff"/>
        </radialGradient>
        <radialGradient id="city"><stop stopColor="white"/><stop offset=".2" stopColor="#b3ffff"/><stop offset="1" stopColor="#42eaff" stopOpacity="0"/></radialGradient>
        <pattern id="land" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#3789a7"/><circle cx="1" cy="1" r=".65" fill="#a3ecff"/></pattern>
        <clipPath id="sphere"><circle cx="185" cy="151" r="126"/></clipPath>
      </defs>
      <g stroke="#73eaff" opacity=".7" strokeWidth=".8">
        <ellipse cx="185" cy="150" rx="162" ry="43" transform="rotate(19 185 150)"/>
        <ellipse cx="185" cy="150" rx="154" ry="51" transform="rotate(-32 185 150)" stroke="#e2acff"/>
        <ellipse cx="185" cy="150" rx="151" ry="60" transform="rotate(54 185 150)"/>
      </g>
      <circle cx="185" cy="151" r="126" fill="url(#planet)" stroke="#8af5ff" strokeWidth="1.5"/>
      <g clipPath="url(#sphere)" stroke="#89e3ff" strokeWidth=".6">
        <g opacity=".46">
          {[27,63,96,118].map(rx=><ellipse key={rx} cx="185" cy="151" rx={rx} ry="126"/>)}
          {[29,48,76,110,150,190,226].map(y=><path key={y} d={`M55 ${y-24} Q185 ${y+26} 315 ${y-24}`}/>)}
        </g>
        <g fill="url(#land)" opacity=".8">
          <path d="M62 121l8-44 32-27 34-9 7 5-14 6 5 5 19-9 4 7-6 11-12 6-2 9 13-6 5 8-10 6 3 5-17 3-9 10-13 7-4 15-11-7-13 5 5 14 15 8-2 6-16-9-15-24Z"/>
          <path d="M119 49l21-17 24-6 2 9-17 6-6-4-9 6zm41-10 34-11 15 7-13 6-7 14-14 2-7 9-6-12 5-8z"/>
          <path d="M212 66l8-17 14-9 29 10 27 23 21 42-10 19-10-13-10 3-11-13-11-2-5-12-14 1-9-10-4 4-7-9-8 3 1 10-13 3 1-9 7-2-1-10 10-4 8-10 4-10-10 12Z"/>
          <path d="M202 69l4-7 4 11-5 4zm-9 5 4-4 1 6-6 1zm5 32 28-8 11 10 17 5 10 22 14 2-9 19-12 9-6 29-21 20-9-12-2-27-13-10-3-16-18-2-5-14Z"/>
          <path d="M106 158l16-4 18 12 9 13 18 4-5 22-18 12-7 22-19 17-4-23 7-22-12-12-8-25Z"/>
        </g>
        <g stroke="#9df9ff" strokeWidth="1" opacity=".85">
          <path d="M82 108Q151 32 230 81T298 121M110 104Q174 126 230 81Q188 7 122 74M82 108Q163 59 246 151M106 159Q161 65 230 81M91 93Q142 85 149 175"/>
        </g>
        {[[100,98],[229,81],[125,73],[259,95],[86,113],[195,117],[134,172]].map(([x,y])=>
          <g key={x} transform={`translate(${x} ${y})`} stroke="none">
            <circle r="12" fill="url(#city)"/>
            {Array.from({length:28},(_,i)=><circle key={i} cx={(Math.sin(i*37)*i*.68).toFixed(2)} cy={(Math.cos(i*27)*i*.48).toFixed(2)} r={i%3===0?1:.5} fill="#fffbd7"/>)}
          </g>)}
      </g>
      {[[42,109],[276,61],[168,92],[314,99],[243,34],[57,138],[106,36]].map(([x,y])=><circle key={x} cx={x} cy={y} r="5" fill="url(#city)"/>)}
    </svg>
  );
}
