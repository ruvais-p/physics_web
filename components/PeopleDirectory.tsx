'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import type { FacultyMember, Scholar, StaffMember } from '@/lib/data';
import { FacultyDirectorySections, ScholarsDirectorySection, StaffDirectorySection } from './PeopleDirectorySections';

interface DirectoryProps {
  faculty?: FacultyMember[];
  scholars?: Scholar[];
  staffList?: StaffMember[];
  section?: string;
}

export default function PeopleDirectory({ faculty = [], scholars = [], staffList = [], section = '' }: DirectoryProps) {
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const match = (person: FacultyMember | Scholar | StaffMember) =>
    [person.name, person.type === 'scholar' ? person.supervisor : person.designation,
      person.type === 'scholar' ? person.topic : person.email].join(' ').toLowerCase().includes(term);
  const teachers = faculty.filter(match);
  const students = scholars.filter(match);
  const staff = staffList.filter(match);
  const count = teachers.length + students.length + staff.length;
  const preview = !section && !term ? 3 : undefined;

  return (
    <div className="people-directory">
      <div className="wrap directory-tools">
        <nav className="section-tabs" aria-label="People directory">
          {Object.entries({ '': 'Overview', faculty: 'Faculty', scholars: 'Research scholars', staff: 'Staff' }).map(([id, name]) =>
            <Link key={id} aria-current={section === id ? 'page' : undefined} href={id ? '/people/' + id : '/people'}>{name}</Link>
          )}
        </nav>
        <label className="filter-field">
          <Search size={18}/><input type="search" placeholder="Search people" aria-label="Search people" value={query} onChange={e => setQuery(e.target.value)} />
        </label>
      </div>
      <div className="space-y-14">
        {count === 0 && <p className="wrap text-center py-12" role="status">{term ? 'No matches. Try a different name.' : 'No profiles available yet.'}</p>}
        {teachers.length > 0 && <FacultyDirectorySections faculty={teachers} previewLimit={preview} />}
        {students.length > 0 && <ScholarsDirectorySection scholars={students} previewLimit={preview} />}
        {staff.length > 0 && <StaffDirectorySection staffList={staff} previewLimit={preview} />}
      </div>
    </div>
  );
}
