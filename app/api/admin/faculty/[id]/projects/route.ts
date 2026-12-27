import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { revalidatePublicPages } from '@/lib/public-cache';
import { authenticateAdmin } from '@/lib/api-auth';
import { calculateProjectStatus } from '@/lib/people';
import { parseOptionalDate, parseOptionalWebUrl } from '@/lib/url-security';

// POST /api/admin/faculty/[id]/projects - Create research project for faculty member
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await authenticateAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: facultyId } = await params;

  try {
    const faculty = await prisma.faculty.findUnique({ where: { id: facultyId } });
    if (!faculty) {
      return NextResponse.json({ error: 'Faculty record not found' }, { status: 404 });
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
        facultyId,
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
    console.error('Admin POST faculty project error:', error);
    return NextResponse.json({ error: 'Failed to create research project' }, { status: 500 });
  }
}
