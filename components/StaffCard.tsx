'use client';

import Portrait from './Portrait';
import { Mail, Phone, MapPin } from 'lucide-react';
import type { StaffMember } from '@/lib/data';

interface StaffCardProps {
  person: StaffMember;
}

export default function StaffCard({ person }: StaffCardProps) {
  return (
    <div className="render-lazy group person-card staff-member-card">
      {/* Top Image */}
      <div className="member-image">
        <Portrait src={person.image} name={person.name} />
      </div>

      {/* Card Details Body */}
      <div className="member-info space-y-1">
        {/* Name */}
        <h3 className="text-oxford transition-colors group-hover:text-cyan-dark">
          {person.name}
        </h3>

        {/* Designation */}
        <p className="text-sm sm:text-base font-semibold text-cyan-accent leading-snug">
          {person.designation}
        </p>

        {/* Room / Office Location */}
        {person.room && (
          <p className="text-xs sm:text-sm text-slate-600 flex items-center gap-1.5 pt-0.5">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{person.room}</span>
          </p>
        )}

        {/* Email */}
        {person.email && (
          <p className="text-xs sm:text-sm text-slate-500 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <a
              href={`mailto:${person.email}`}
              className="text-cyan-dark hover:underline"
            >
              {person.email}
            </a>
          </p>
        )}

        {/* Phone */}
        {person.phone && (
          <p className="text-xs sm:text-sm text-slate-500 flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <a
              href={`tel:${person.phone}`}
              className="text-slate-600 hover:text-slate-900"
            >
              {person.phone}
            </a>
          </p>
        )}
      </div>
    </div>
  );
}
