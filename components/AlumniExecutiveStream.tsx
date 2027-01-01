'use client';

import { useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Portrait from './Portrait';

export interface AlumniExecutiveMember {
  id: string;
  name: string;
  role: string;
  batch?: string | null;
  image: string | null;
}

export default function AlumniExecutiveStream({ initialExecutives = [] }: {
  initialExecutives?: AlumniExecutiveMember[];
}) {
  const track = useRef<HTMLDivElement>(null);
  if (!initialExecutives.length) return null;

  function move(direction: number) {
    const row = track.current;
    if (!row) return;
    const end = row.scrollWidth - row.clientWidth;
    const step = (row.firstElementChild?.getBoundingClientRect().width ?? 0) + parseFloat(getComputedStyle(row).columnGap);
    const next = row.scrollLeft + direction * step;
    row.scrollTo({
      left: direction > 0 && row.scrollLeft >= end - 1 ? 0 : direction < 0 && row.scrollLeft <= 1 ? end : next,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  return (
    <section className="wrap committee" id="alumni-executive-members" aria-label="Alumni executive committee">
      <div className="section-heading">
        <div><div className="eyebrow">Alumni association</div><h2>Executive committee</h2></div>
        {initialExecutives.length > 1 && <div className="notice-nav">
          <button aria-label="Previous member" onClick={() => move(-1)}><ArrowLeft size={18}/></button>
          <button aria-label="Next member" onClick={() => move(1)}><ArrowRight size={18}/></button>
        </div>}
      </div>
      <div className="member-track" ref={track} tabIndex={0}>
        {initialExecutives.map(member =>
          <article key={member.id} className="person-card">
            <div className="member-image"><Portrait src={member.image} name={member.name} /></div>
            <div className="member-info">
              <span>{member.role}</span>
              <h3>{member.name}</h3>
              {member.batch && <p>{member.batch}</p>}
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
