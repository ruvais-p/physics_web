import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { revalidatePublicPages } from '@/lib/public-cache';
import { verifyFacultyToken } from '@/lib/auth';
import { calculateProjectStatus } from '@/lib/people';
import { parseOptionalDate, parseOptionalWebUrl } from '@/lib/url-security';

// GET /api/faculty/projects - Fetch logged-in faculty's projects
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('faculty_token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyFacultyToken(token);
    if (!payload || !payload.id) {
      return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 });
    }

    const currentFaculty = await prisma.faculty.findUnique({
      where: { id: payload.id },
      select: { name: true },
    });

    const projects = await prisma.facultyProject.findMany({
      where: {
        OR: [
          { facultyId: payload.id },
          ...(currentFaculty?.name ? [{ otherFaculty: { contains: currentFaculty.name, mode: 'insensitive' as const } }] : []),
        ],
      },
      include: {
        faculty: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(projects);
  } catch (error) {
    console.error('GET /api/faculty/projects error:', error);
    return NextResponse.json({ error: 'Failed to fetch research projects' }, { status: 500 });
  }
}

// POST /api/faculty/projects - Create a new research project
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('faculty_token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyFacultyToken(token);
    if (!payload || !payload.id) {
      return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 });
    }

    const body = await request.json();
    const { title, description, agency, role, funding, startDate, endDate, externalLink, otherFaculty } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Project Title is required.' }, { status: 400 });
    }

    const parsedStart = parseOptionalDate(startDate, 'start date');
    if (parsedStart.error) {
      return NextResponse.json({ error: parsedStart.error }, { status: 400 });
    }
    const parsedEnd = parseOptionalDate(endDate, 'end date');
    if (parsedEnd.error) {
      return NextResponse.json({ error: parsedEnd.error }, { status: 400 });
    }
    const parsedLink = parseOptionalWebUrl(externalLink, 'External link', false);
    if (parsedLink.error) {
      return NextResponse.json({ error: parsedLink.error }, { status: 400 });
    }

    const status = calculateProjectStatus(parsedEnd.date);

    const newProject = await prisma.facultyProject.create({
      data: {
        facultyId: payload.id,
        title: title.trim(),
        description: description?.trim() || null,
        agency: agency?.trim() || null,
        role: role?.trim() || 'Principal Investigator',
        funding: funding?.trim() || null,
        startDate: parsedStart.date,
        endDate: parsedEnd.date,
        externalLink: parsedLink.url,
        otherFaculty: otherFaculty?.trim() || null,
        status,
      },
    });

    revalidatePublicPages();
    return NextResponse.json(newProject, { status: 201 });
  } catch (error) {
    console.error('POST /api/faculty/projects error:', error);
    return NextResponse.json({ error: 'Failed to create research project' }, { status: 500 });
  }
}
