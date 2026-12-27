import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { saveImageAsWebp } from '@/lib/image';
import { parseOptionalDate, sanitizeWebUrl } from '@/lib/url-security';
import { revalidatePublicPages } from '@/lib/public-cache';
import { deleteUploadedFile } from '@/lib/file-security';

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const record = await prisma.news.findUnique({
      where: { id },
    });
    if (!record) {
      return NextResponse.json({ error: 'News item not found' }, { status: 404 });
    }
    return NextResponse.json(record);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch news item' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: Params) {
  const user = await getAdminSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized. Admin session required.' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const existing = await prisma.news.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json({ error: 'News item not found' }, { status: 404 });
    }

    const contentType = request.headers.get('content-type') || '';
    let title = existing.title;
    let description = existing.description;
    let dateStr = existing.date ? new Date(existing.date).toISOString() : '';
    let link = existing.link;
    let imagePath = existing.image;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      if (formData.has('title')) title = (formData.get('title') as string || '').trim();
      if (formData.has('description')) description = (formData.get('description') as string || '').trim();
      if (formData.has('date')) dateStr = (formData.get('date') as string || '').trim();
      if (formData.has('link')) {
        const linkInput = (formData.get('link') as string || '').trim();
        link = linkInput ? sanitizeWebUrl(linkInput, false) : null;
      }

      const imageFile = formData.get('image') as File | null;
      const imageUrlInput = (formData.get('imageUrl') as string || '').trim();

      if (imageFile && imageFile.size > 0) {
        const { relativePath } = await saveImageAsWebp(
          imageFile,
          'public/uploads',
          'news',
          { quality: 85, maxWidth: 1920 }
        );
        imagePath = relativePath;
      } else if (imageUrlInput) {
        imagePath = sanitizeWebUrl(imageUrlInput) || imagePath;
      }
    } else {
      const body = await request.json();
      if (body.title !== undefined) title = String(body.title).trim();
      if (body.description !== undefined) description = String(body.description).trim();
      if (body.date !== undefined) dateStr = String(body.date).trim();
      if (body.link !== undefined) link = body.link ? sanitizeWebUrl(body.link, false) : null;
      if (body.image !== undefined) imagePath = sanitizeWebUrl(body.image) || imagePath;
    }

    if (!title) {
      return NextResponse.json({ error: 'News title is required.' }, { status: 400 });
    }
    if (!description) {
      return NextResponse.json({ error: 'News description is required.' }, { status: 400 });
    }

    let newsDate = existing.date;
    if (dateStr) {
      const parsedDate = parseOptionalDate(dateStr, 'news date');
      if (parsedDate.error || !parsedDate.date) {
        return NextResponse.json({ error: parsedDate.error || 'Invalid news date format.' }, { status: 400 });
      }
      newsDate = parsedDate.date;
    }

    await prisma.news.update({
      where: { id },
      data: {
        title,
        description,
        image: imagePath || null,
        date: newsDate,
        link,
      },
    });

    if (existing.image && existing.image !== (imagePath || null) && existing.image.startsWith('/uploads/')) {
      await deleteUploadedFile(existing.image, '').catch(() => {});
    }

    revalidatePublicPages();

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('Error updating news:', error);
    const message = error instanceof Error ? error.message : 'Failed to update news.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const user = await getAdminSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized. Admin session required.' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const existing = await prisma.news.findUnique({
      where: { id },
      select: { image: true },
    });
    await prisma.news.delete({
      where: { id },
    });
    if (existing?.image?.startsWith('/uploads/')) {
      await deleteUploadedFile(existing.image, '').catch(() => {});
    }
    revalidatePublicPages();
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete news item.' }, { status: 500 });
  }
}
