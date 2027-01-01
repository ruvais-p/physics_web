import { getProfileLinks } from '@/lib/profile-links';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/public-prisma';
import { isScholarActive } from '@/lib/people';
import { sanitizeWebUrl } from '@/lib/url-security';

// GET /api/public/faculty - Fetch all active faculty members for public pages
export async function GET() {
  try {
    const facultyList = await prisma.faculty.findMany({
      where: { isActive: true },
      include: {
        profile: true,
        documents: true,
        descriptionRecord: true,
        students: true,
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    const formattedFaculty = facultyList.map((f) => {
      const { socialLinks, customProfiles } = getProfileLinks(f.profile?.profiles);

      return {
        id: f.id,
        name: f.name,
        email: f.email,
        designation: f.designation || 'Faculty Member',
        department: f.department || 'Department of Physics',
        qualification: f.qualification || 'Ph.D. in Physics',
        phone: f.profile?.phone || f.phone || '',
        room: f.room || 'Department Building',
        bio: f.descriptionRecord?.description || f.bio || 'Faculty member in the Department of Physics.',
        image: f.documents?.image || '/faculty.png',
        cvUrl: sanitizeWebUrl(f.documents?.cv) || null,
        isRetired: Boolean(f.isRetired),
        socialLinks,
        customProfiles,
        type: 'faculty' as const,
        students: f.students
          .filter((s) => isScholarActive(s.expiryDate))
          .map((s) => ({
          id: s.uid,
          name: s.name,
          description: s.description,
          image: s.image || '/faculty.png',
          supervisor: f.name,
          topic: s.description || 'Guided Student Project',
          fellowship: 'Research Fellowship',
          joiningYear: new Date(s.createdAt).getFullYear(),
          email: f.email,
          type: 'scholar' as const,
        })),
      };
    });

    return NextResponse.json(formattedFaculty);
  } catch (error) {
    console.error('GET /api/public/faculty error:', error);
    return NextResponse.json({ error: 'Failed to fetch public faculty list' }, { status: 500 });
  }
}
