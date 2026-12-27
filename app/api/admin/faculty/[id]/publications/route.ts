import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { revalidatePublicPages } from '@/lib/public-cache';
import { authenticateAdmin } from '@/lib/api-auth';
import { parseOptionalDate, parseOptionalWebUrl } from '@/lib/url-security';

// GET /api/admin/faculty/[id]/publications - Fetch all publications for a faculty member
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await authenticateAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: facultyId } = await params;

  try {
    const publications = await prisma.facultyPublication.findMany({
      where: { facultyId },
      orderBy: { publicationDate: 'desc' },
    });

    return NextResponse.json(publications);
  } catch (error) {
    console.error('Admin GET faculty publications error:', error);
    return NextResponse.json({ error: 'Failed to fetch publications' }, { status: 500 });
  }
}

// POST /api/admin/faculty/[id]/publications - Create a publication for a faculty member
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
    const { title, journal, authors, publicationDate, externalLink, doi, category, description } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Publication Title is required.' }, { status: 400 });
    }

    const parsedDate = parseOptionalDate(publicationDate, 'publication date');
    if (parsedDate.error) {
      return NextResponse.json({ error: parsedDate.error }, { status: 400 });
    }
    const parsedLink = parseOptionalWebUrl(externalLink, 'External link', false);
    if (parsedLink.error) {
      return NextResponse.json({ error: parsedLink.error }, { status: 400 });
    }

    const newPublication = await prisma.facultyPublication.create({
      data: {
        facultyId,
        title: title.trim(),
        journal: journal?.trim() || null,
        authors: authors?.trim() || null,
        publicationDate: parsedDate.date,
        externalLink: parsedLink.url,
        doi: doi?.trim() || null,
        category: category?.trim() || 'Journal Article',
        description: description?.trim() || null,
      },
    });

    revalidatePublicPages();
    return NextResponse.json(newPublication, { status: 201 });
  } catch (error) {
    console.error('Admin POST faculty publication error:', error);
    return NextResponse.json({ error: 'Failed to create publication' }, { status: 500 });
  }
}
