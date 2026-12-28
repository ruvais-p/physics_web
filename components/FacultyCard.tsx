'use client';

import { useState } from 'react';
import Portrait from './Portrait';
import type { FacultyMember, Scholar } from '@/lib/data';

interface FacultyCardProps {
  person: FacultyMember | Scholar;
  eager?: boolean;
}

export default function FacultyCard({ person, eager }: FacultyCardProps) {
  const [expanded, setExpanded] = useState(false);
  const isFaculty = person.type === 'faculty';
  const details = isFaculty
    ? [person.designation, person.qualification, person.room && `Office Room: ${person.room}`]
    : ['Ph.D. Research Scholar', `Supervisor: ${person.supervisor}`, person.topic && `Topic: ${person.topic}`];

  return (
    <div className="render-lazy group person-card faculty-member-card">
      <div className="member-image">
        <Portrait src={person.image} name={person.name} eager={eager} />
      </div>
      <div className="member-info">
        <h3 className="text-oxford transition-colors group-hover:text-cyan-dark">{person.name}</h3>
        <p className={`mt-1 text-slate-600 ${expanded ? '' : 'line-clamp-4'}`}>
          {details.filter(Boolean).join(' | ')}
        </p>
        {isFaculty ? (
          <span className="profile-link">View profile &rarr;</span>
        ) : (
          <button type="button" className="profile-link hover:underline"
            aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Read Less' : 'Read More'}
          </button>
        )}
      </div>
    </div>
  );
}
