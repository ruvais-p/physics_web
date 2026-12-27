import { prisma } from '@/lib/prisma';
import type { FacultyMember, Scholar, StaffMember } from '@/lib/data';

/** Returns true when a research scholar has no expiryDate or it has not passed today's end-of-day. */
export function isScholarActive(
  expiryDate?: Date | string | null,
  now: Date = new Date()
): boolean {
  if (!expiryDate) return true;
  const exp = new Date(expiryDate);
  if (isNaN(exp.getTime())) return true;
  exp.setHours(23, 59, 59, 999);
  return exp >= now;
}

/** Filters expired scholars and strips internal expiryDate from entity student lists. */
export function filterActiveEntityStudents<T extends { expiryDate?: Date | string | null }>(
  students: T[]
): Array<Omit<T, 'expiryDate'>> {
  const now = new Date();
  return students
    .filter((s) => isScholarActive(s.expiryDate, now))
    .map((s) => {
      const rest = { ...s };
      delete rest.expiryDate;
      return rest as Omit<T, 'expiryDate'>;
    });
}

/** Computes project status ('Ongoing' or 'Completed') from a parsed optional end date. */
export function calculateProjectStatus(endDate: Date | null): string {
  if (!endDate) return 'Ongoing';
  return endDate < new Date() ? 'Completed' : 'Ongoing';
}

/**
 * Fetches active faculty members and active (non-expired) research scholars.
 */
export async function getPeople(): Promise<{
  faculty: FacultyMember[];
  scholars: Scholar[];
}> {
  try {
    const records = await prisma.faculty.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        designation: true,
        qualification: true,
        room: true,
        bio: true,
        isRetired: true,
        documents: {
          select: { image: true },
        },
        students: {
          select: {
            uid: true,
            name: true,
            description: true,
            image: true,
            expiryDate: true,
            createdAt: true,
          },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    const faculty: FacultyMember[] = records.map((record) => ({
      id: record.id,
      name: record.name,
      designation: record.designation || '',
      qualification: record.qualification || '',
      email: record.email,
      phone: record.phone || '',
      room: record.room || '',
      researchFocus: [],
      bio: record.bio || '',
      publicationsCount: 0,
      citations: 0,
      image: record.documents?.image || '/faculty.png',
      isRetired: record.isRetired,
      type: 'faculty',
    }));

    const now = new Date();
    const scholars: Scholar[] = records.flatMap((record) =>
      record.students
        .filter((student) => isScholarActive(student.expiryDate, now))
        .map((student) => ({
          id: student.uid,
          name: student.name,
          supervisor: record.name,
          topic: student.description || '',
          joiningYear: student.createdAt.getFullYear(),
          image: student.image || '/faculty.png',
          expiryDate: student.expiryDate ? student.expiryDate.toISOString().slice(0, 10) : null,
          type: 'scholar',
        })),
    );

    return { faculty, scholars };
  } catch (error) {
    console.error('Failed to fetch people from the database:', error);
    return { faculty: [], scholars: [] };
  }
}

/**
 * Fetches active administrative and office staff members.
 */
export async function getOfficeStaff(): Promise<StaffMember[]> {
  try {
    const records = await prisma.staff.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        designation: true,
        email: true,
        phone: true,
        room: true,
        image: true,
        sortOrder: true,
        isActive: true,
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return records.map((record) => ({
      id: record.id,
      name: record.name,
      designation: record.designation,
      email: record.email || undefined,
      phone: record.phone || undefined,
      room: record.room || undefined,
      image: record.image || '/faculty.png',
      sortOrder: record.sortOrder,
      isActive: record.isActive,
      type: 'staff',
    }));
  } catch (error) {
    console.error('Failed to fetch office staff from the database:', error);
    return [];
  }
}

/**
 * Groups faculty members into Head of Department, active Faculty Members, and Retired Faculty.
 */
export function groupFacultyMembers(faculty: FacultyMember[]) {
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
