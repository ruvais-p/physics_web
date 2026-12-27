const steps = Array.from({ length: 13 }, (_, i) => i);

function Drawing({ section }: { section: string }) {
  switch (section) {
    case 'courses':
    case 'library':
      // Standing waves with shared nodes.
      return <g transform="rotate(-22)">
        {steps.map(i => <path key={i} d={`M-210 0 Q-140 ${(i - 6) * 49} -70 0 T70 0 T210 0`} />)}
      </g>;
    case 'research':
    case 'journals':
    case 'facilities':
    case 'projects':
    case 'centres':
      return <g>
        {steps.map(i => <ellipse key={i} rx="180" ry="72" transform={`rotate(${i * 6 - 70})`} />)}
        <circle r="9" fill="currentColor" />
      </g>;
    case 'people':
    case 'alumni':
      // Linked lattice sites.
      return <g transform="rotate(15)">
        {[-2,-1,0,1,2].map(row => [-2,-1,0,1,2].map(col =>
          <g key={row + ':' + col} transform={`translate(${col * 70 + (row % 2 ? 35 : 0)} ${row * 60})`}>
            <path d="M0 0H70 M0 0L35 60 M0 0L-35 60" />
            <circle r="5" fill="currentColor" />
          </g>
        ))}
      </g>;
    case 'news':
    case 'events':
    case 'announcements':
      return <>{steps.map(i => <circle key={i} r={24 + i * 13} />)}</>;
    case 'contact':
      return <g transform="rotate(-24)">
        <circle r="166" />
        {steps.slice(1,7).map(i => <ellipse key={i} rx={i * 26} ry="166" />)}
        {steps.slice(1).map(i => <path key={i} d={`M-166 ${(i - 6) * 23}h332`} />)}
      </g>;
    default:
      return <>{[0,60,120].map(angle => <g key={angle} transform={`rotate(${angle})`}>
        {[0,1,2,3].map(i => <ellipse key={i} rx={48 + i * 7} ry={167 + i * 6} />)}
        <circle cy="177" r="7" fill="currentColor" />
      </g>)}<circle r="15" fill="currentColor" /></>;
  }
}

export default function PageEngraving({ section }: { section: string }) {
  return (
    <div className="page-engraving" aria-hidden="true">
      <svg viewBox="-210 -210 420 420" fill="none" stroke="currentColor" strokeWidth="1.35">
        <Drawing section={section} />
      </svg>
      <svg viewBox="0 0 410 300" fill="none" stroke="currentColor" strokeWidth="1.15">
        {steps.map(i => <path key={i} d={`M-5 ${20 + i * 20} C140 ${-50 + i * 15} 220 ${370 - i * 28} 410 155`} />)}
      </svg>
    </div>
  );
}
