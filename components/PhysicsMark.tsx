// The department's original D–atom–P mark, shared by the header, intro and footer.
export default function PhysicsMark() {
  return (
    <svg className="physics-mark" viewBox="-12 -12 255 184" fill="currentColor" aria-hidden="true">
      <text x="2" y="124" fontFamily="Georgia, 'Times New Roman', serif" fontSize="110" fontWeight="900">D</text>
      <g transform="translate(112 80)">
        <g className="orbits" stroke="currentColor" strokeWidth="3.5" fill="none">
          {[0, 60, -60].map(angle => <ellipse key={angle} rx="25" ry="70" transform={'rotate(' + angle + ')'} />)}
        </g>
        <circle r="16" />
      </g>
      <text x="145" y="124" fontFamily="Georgia, 'Times New Roman', serif" fontSize="110" fontWeight="900">P</text>
    </svg>
  );
}
