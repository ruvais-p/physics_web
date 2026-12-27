import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { saveImageAsWebp, isAllowedImageType } from '@/lib/image';
import { getAdminSession } from '@/lib/api-auth';

import { revalidatePublicPages } from '@/lib/public-cache';
import { deleteUploadedFile } from '@/lib/file-security';
import { parseOptionalWebUrl } from '@/lib/url-security';

interface Params {
  params: Promise<{ id: string }>;
}

// GET /api/events/[id]/images - Fetch all gallery images for an event
export async function GET(_request: Request, { params }: Params) {
  try {
    const resolvedParams = await params;
    const eventId = parseInt(resolvedParams.id, 10);

    if (isNaN(eventId)) {
      return NextResponse.json({ error: 'Invalid event ID' }, { status: 400 });
    }

    const images = await prisma.eventImage.findMany({
      where: { eventId },
      orderBy: { sortOrder: 'asc' },
    });

    return NextResponse.json(images);
  } catch (error) {
    console.error('Error fetching event gallery images:', error);
    return NextResponse.json({ error: 'Failed to fetch event gallery images' }, { status: 500 });
  }
}

// POST /api/events/[id]/images - Upload multiple gallery images (Max 20 total limit)
export async function POST(request: Request, { params }: Params) {
  const user = await getAdminSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized. Admin session required.' }, { status: 401 });
  }

  try {
    const resolvedParams = await params;
    const eventId = parseInt(resolvedParams.id, 10);

    if (isNaN(eventId)) {
      return NextResponse.json({ error: 'Invalid event ID' }, { status: 400 });
    }

    // 1. Verify Event existence
    const existingEvent = await prisma.event.findUnique({
      where: { id: eventId },
      include: { images: true },
    });

    if (!existingEvent) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const currentImageCount = existingEvent.images.length;
    const MAX_PHOTOS = 20;

    const contentType = request.headers.get('content-type') || '';
    const itemsToCreate: { imagePath: string; caption: string | null }[] = [];
    const uploadedPathsToCleanup: string[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const rawFiles = [
        ...formData.getAll('images'),
        ...formData.getAll('images[]'),
        ...formData.getAll('image'),
      ] as File[];
      const files = rawFiles.filter((f) => f && typeof f === 'object' && f.size > 0);

      const rawUrls = [
        ...formData.getAll('imageUrls'),
        ...formData.getAll('imageUrl'),
      ] as string[];
      const urls = rawUrls.filter((u) => typeof u === 'string' && u.trim());

      const rawCaptions = [
        ...formData.getAll('captions'),
        ...formData.getAll('captions[]'),
      ] as string[];

      const totalIncoming = files.length + urls.length;
      if (currentImageCount + totalIncoming > MAX_PHOTOS) {
        return NextResponse.json(
          { error: `Gallery limit exceeded! Maximum ${MAX_PHOTOS} photos allowed per event. Currently has ${currentImageCount} photo(s).` },
          { status: 400 }
        );
      }

      // Validate all files & URLs before writing anything to disk
      for (const file of files) {
        if (file.size > 10 * 1024 * 1024) {
          return NextResponse.json({ error: `File ${file.name} exceeds maximum 10MB size limit.` }, { status: 400 });
        }
        if (!isAllowedImageType(file.type || file.name)) {
          return NextResponse.json({ error: `File ${file.name} is not a supported image format.` }, { status: 400 });
        }
      }

      const validatedUrls: string[] = [];
      for (const urlStr of urls) {
        const parsed = parseOptionalWebUrl(urlStr, 'Image URL', true);
        if (parsed.error || !parsed.url) {
          return NextResponse.json({ error: parsed.error || 'Invalid image URL.' }, { status: 400 });
        }
        validatedUrls.push(parsed.url);
      }

      const uploadDir = 'public/uploads/events';

      try {
        for (let i = 0; i < files.length; i++) {
          const { relativePath } = await saveImageAsWebp(
            files[i],
            uploadDir,
            `gallery_${eventId}`,
            { quality: 85, maxWidth: 1920 }
          );
          uploadedPathsToCleanup.push(relativePath);
          const captionVal = rawCaptions[i] ? String(rawCaptions[i]).trim() : '';
          itemsToCreate.push({
            imagePath: relativePath,
            caption: captionVal || null,
          });
        }
      } catch (writeErr) {
        for (const p of uploadedPathsToCleanup) {
          await deleteUploadedFile(p, 'events').catch(() => {});
        }
        throw writeErr;
      }

      for (let j = 0; j < validatedUrls.length; j++) {
        const captionVal = rawCaptions[files.length + j] ? String(rawCaptions[files.length + j]).trim() : '';
        itemsToCreate.push({
          imagePath: validatedUrls[j],
          caption: captionVal || null,
        });
      }
    } else {
      const body = await request.json();
      const urls: string[] = Array.isArray(body.imageUrls)
        ? body.imageUrls.filter((u: unknown): u is string => typeof u === 'string' && u.trim().length > 0)
        : [];
      const bodyCaptions: unknown[] = Array.isArray(body.captions) ? body.captions : [];

      if (currentImageCount + urls.length > MAX_PHOTOS) {
        return NextResponse.json(
          { error: `Gallery limit exceeded! Maximum ${MAX_PHOTOS} photos allowed per event. Currently has ${currentImageCount} photo(s).` },
          { status: 400 }
        );
      }

      for (let idx = 0; idx < urls.length; idx++) {
        const parsed = parseOptionalWebUrl(urls[idx], 'Image URL', true);
        if (parsed.error || !parsed.url) {
          return NextResponse.json({ error: parsed.error || 'Invalid image URL.' }, { status: 400 });
        }
        const rawCap = bodyCaptions[idx];
        const captionVal = typeof rawCap === 'string' ? rawCap.trim() : '';
        itemsToCreate.push({
          imagePath: parsed.url,
          caption: captionVal || null,
        });
      }
    }

    if (itemsToCreate.length === 0) {
      return NextResponse.json({ error: 'No valid image files or URLs provided for upload.' }, { status: 400 });
    }

    // Get highest current sortOrder
    const lastImage = await prisma.eventImage.findFirst({
      where: { eventId },
      orderBy: { sortOrder: 'desc' },
    });

    const startOrder = lastImage ? lastImage.sortOrder + 1 : 1;

    // Create EventImage database records (roll back saved files if DB write fails)
    let createdRecords;
    try {
      createdRecords = await prisma.$transaction(
        itemsToCreate.map((item, index) =>
          prisma.eventImage.create({
            data: {
              eventId,
              imagePath: item.imagePath,
              caption: item.caption,
              sortOrder: startOrder + index,
            },
          })
        )
      );
    } catch (dbErr) {
      for (const p of uploadedPathsToCleanup) {
        await deleteUploadedFile(p, 'events').catch(() => {});
      }
      throw dbErr;
    }

    revalidatePublicPages();
    return NextResponse.json(createdRecords, { status: 201 });
  } catch (error) {
    console.error('Error uploading event gallery images:', error);
    return NextResponse.json({ error: 'Failed to upload gallery images' }, { status: 500 });
  }
}
