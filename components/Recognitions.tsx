import { Award, BookOpen, Microscope, Trophy } from 'lucide-react';

export const recognitions = [
  { label: 'NAAC A+', detail: 'Accreditation', Icon: Award },
  { label: 'NIRF Top 40', detail: 'National ranking', Icon: Trophy },
  { label: 'DST-FIST', detail: 'Research infrastructure', Icon: Microscope },
  { label: 'UGC-SAP', detail: 'Academic support', Icon: BookOpen },
];

function Laurels() {
  return (
    <svg className="laurels" viewBox="0 0 96 64" fill="currentColor">
      {[1, -1].map(side => (
        <g key={side} transform={`translate(48 0) scale(${side} 1)`}>
          <path d="M-4 60 Q-40 53 -35 14" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M-35 17Q-37 10 -29 3Q-28 11 -35 17
                   M-35 27Q-42 23 -42 13Q-35 18 -35 27
                   M-34 30Q-35 21 -28 17Q-28 26 -34 30
                   M-31 39Q-40 36 -44 26Q-33 29 -31 39
                   M-29 41Q-34 33 -28 28Q-25 35 -29 41
                   M-23 50Q-34 49 -40 40Q-29 40 -23 50
                   M-21 50Q-28 45 -24 37Q-18 43 -21 50
                   M-10 57Q-20 61 -30 53Q-19 50 -10 57
                   M-9 57Q-18 54 -18 45Q-10 48 -9 57" />
        </g>
      ))}
    </svg>
  );
}

export default function Recognitions() {
  return (
    <ul className="hero-honours" aria-label="Accreditation, ranking and support">
      {recognitions.map(({ label, detail, Icon }) => (
        <li key={label}>
          <span className="honour-emblem" aria-hidden="true">
            <Laurels />
            <Icon strokeWidth={1.8} />
          </span>
          <strong>{label}</strong>
          <span className="honour-detail">{detail}</span>
        </li>
      ))}
    </ul>
  );
}
