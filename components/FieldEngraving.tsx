// Two fans of curves form a fine-line interference pattern.
const lines = Array.from({ length: 23 }, (_, i) => {
  const t = i / 22;
  return `M 0 ${305 + t * 210} C 280 ${155 - t * 290} 490 ${470 + t * 210} 830 ${190 + t * 90} S 1230 ${-15 + t * 410} 1500 ${100 - t * 240}`;
}).join(' ');

export default function FieldEngraving() {
  return (
    <svg className="field-engraving" viewBox="0 0 1440 560" preserveAspectRatio="none"
      aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="0.85">
      <path d={lines} />
      <path d={lines} transform="translate(1440 685) rotate(180)" opacity=".65" />
    </svg>
  );
}
