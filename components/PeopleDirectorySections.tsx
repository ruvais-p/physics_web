import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import FacultyCard from '@/components/FacultyCard';
import StaffCard from '@/components/StaffCard';
import type { FacultyMember, Scholar, StaffMember } from '@/lib/data';

/**
 * Groups faculty members into Head of Department, active Faculty Members, and Retired Faculty.
 */
function groupFacultyMembers(faculty: FacultyMember[]) {
  const isHod = (member: FacultyMember) => {
    const des = (member.designation || '').toLowerCase();
    return des.includes('head') || des.includes('hod');
  };

  return {
    hodList: faculty.filter((f) => !f.isRetired && isHod(f)),
    otherFacultyList: faculty.filter((f) => !f.isRetired && !isHod(f)),
    retiredFacultyList: faculty.filter((f) => Boolean(f.isRetired)),
  };
}


function EmptyGroupNotice({ label }: { label: string }) {
  return (
    <section className="wrap">
      <div className="rounded-3xl border border-slate-200 bg-white/80 px-6 py-14 text-center text-slate-600 font-sans">
        No {label} found at the moment.
      </div>
    </section>
  );
}

function ViewAllGroupButton({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <div className="flex justify-center pt-2">
      <Link
        href={href}
        className="group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-oxford text-white hover:bg-cyan-dark text-sm font-bold font-sans shadow-sm hover:shadow-md transition-all"
      >
        <span>{label}</span>
        <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-1 transition-transform" />
      </Link>
    </div>
  );
}

/**
 * Renders Head of Department, Faculty Members, and Retired Faculty sections.
 * When `previewLimit` is set, shows a preview of active faculty and links to `/people/faculty`.
 */
export function FacultyDirectorySections({
  faculty,
  previewLimit,
  showEmptyState = false,
}: {
  faculty: FacultyMember[];
  previewLimit?: number;
  showEmptyState?: boolean;
}) {
  const { hodList, otherFacultyList, retiredFacultyList } = groupFacultyMembers(faculty);
  const visibleFaculty = previewLimit ? otherFacultyList.slice(0, previewLimit) : otherFacultyList;
  const isPreview = Boolean(previewLimit);
  const hasAny =
    hodList.length > 0 ||
    otherFacultyList.length > 0 ||
    (!isPreview && retiredFacultyList.length > 0);

  if (!hasAny) {
    return showEmptyState ? <EmptyGroupNotice label="faculty members" /> : null;
  }

  return (
    <>
      {hodList.length > 0 && (
        <section className="wrap space-y-8">
          <div className="directory-title">
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold text-oxford tracking-tight">
              Head of Department
            </h2>
          </div>
          <div className="hod-row">
            {hodList.map((person) => (
              <Link key={person.id} href={`/people/${person.id}`} className="block">
                <FacultyCard person={person} eager />
              </Link>
            ))}
          </div>
          {isPreview && visibleFaculty.length === 0 && (
            <ViewAllGroupButton
              href="/people/faculty"
              label="View All Faculty Members"
            />
          )}
        </section>
      )}

      {visibleFaculty.length > 0 && (
        <section className="wrap space-y-8">
          <div className="directory-title">
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold text-oxford tracking-tight">
              Faculty Members
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 font-sans">
            {visibleFaculty.map((person) => (
              <Link key={person.id} href={`/people/${person.id}`} className="block h-full">
                <FacultyCard person={person} />
              </Link>
            ))}
          </div>
          {isPreview && (
            <ViewAllGroupButton
              href="/people/faculty"
              label="View All Faculty Members"
            />
          )}
        </section>
      )}

      {!isPreview && retiredFacultyList.length > 0 && (
        <section className="wrap space-y-8">
          <div className="directory-title">
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold text-oxford tracking-tight">
              Retired Faculty
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 font-sans">
            {retiredFacultyList.map((person) => (
              <Link key={person.id} href={`/people/${person.id}`} className="block h-full">
                <FacultyCard person={person} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/**
 * Renders the Research Scholars grid section, optionally limited to a preview count.
 */
export function ScholarsDirectorySection({
  scholars,
  previewLimit,
  showEmptyState = false,
}: {
  scholars: Scholar[];
  previewLimit?: number;
  showEmptyState?: boolean;
}) {
  if (scholars.length === 0) {
    return showEmptyState ? <EmptyGroupNotice label="research scholars" /> : null;
  }

  const visibleScholars = previewLimit ? scholars.slice(0, previewLimit) : scholars;

  return (
    <section className="wrap space-y-8">
      <div className="directory-title">
        <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold text-oxford tracking-tight">
          Research Scholars
        </h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 font-sans">
        {visibleScholars.map((person) => (
          <div key={person.id} className="h-full">
            <FacultyCard person={person} />
          </div>
        ))}
      </div>
      {previewLimit && (
        <ViewAllGroupButton
          href="/people/scholars"
          label="View All Research Scholars"
        />
      )}
    </section>
  );
}

/**
 * Renders the Administrative & Office Staff grid section, optionally limited to a preview count.
 */
export function StaffDirectorySection({
  staffList,
  previewLimit,
  showEmptyState = false,
}: {
  staffList: StaffMember[];
  previewLimit?: number;
  showEmptyState?: boolean;
}) {
  if (staffList.length === 0) {
    return showEmptyState ? <EmptyGroupNotice label="staff members" /> : null;
  }

  const visibleStaff = previewLimit ? staffList.slice(0, previewLimit) : staffList;

  return (
    <section className="wrap space-y-8">
      <div className="directory-title">
        <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold text-oxford tracking-tight">
          Administrative &amp; Office Staff
        </h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 font-sans">
        {visibleStaff.map((person) => (
          <div key={person.id} className="h-full">
            <StaffCard person={person} />
          </div>
        ))}
      </div>
      {previewLimit && (
        <ViewAllGroupButton
          href="/people/staff"
          label="View All Staff Members"
        />
      )}
    </section>
  );
}
