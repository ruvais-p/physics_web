import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { saveImageAsWebp } from '@/lib/image';
import { sanitizeWebUrl } from '@/lib/url-security';
import { revalidatePublicPagesAndTv } from '@/lib/public-cache';
import { hasPdfSignature } from '@/lib/file-security';
import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';

export async function POST(request: Request) {
  const user = await getAdminSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized. Admin session required.' }, { status: 401 });
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    let title = '';
    let description = '';
    let startDateStr = '';
    let endDateStr = '';
    let venue: string | null = null;
    let applyLink: string | null = null;
    let pdfPath: string | null = null;
    let notificationCategory = 'General';
    let imagePath = '';
    let targets: string[] = [];
    let tvDuration = 12;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      title = (formData.get('title') as string || '').trim();
      description = (formData.get('description') as string || '').trim();
      startDateStr = (formData.get('startDate') as string || formData.get('date') as string || '').trim();
      endDateStr = (formData.get('endDate') as string || '').trim();
      
      const venueInput = (formData.get('venue') as string || '').trim();
      if (venueInput) venue = venueInput;

      const tvDurInput = (formData.get('tvDuration') as string || '').trim();
      if (tvDurInput) {
        const parsedDur = parseInt(tvDurInput, 10);
        if (!isNaN(parsedDur) && parsedDur >= 5 && parsedDur <= 120) {
          tvDuration = parsedDur;
        }
      }

      const applyLinkInput = (formData.get('apply_link') as string || formData.get('link') as string || '').trim();
      if (applyLinkInput) applyLink = sanitizeWebUrl(applyLinkInput, false);

      const categoryInput = (formData.get('notificationCategory') as string || formData.get('category') as string || '').trim();
      if (categoryInput) notificationCategory = categoryInput;

      const targetsRaw = formData.get('targets') as string || '';
      try {
        targets = JSON.parse(targetsRaw);
      } catch {
        targets = targetsRaw.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
      }

      const imageFile = formData.get('image') as File | null;
      const imageUrlInput = (formData.get('imageUrl') as string || '').trim();

      if (imageFile && imageFile.size > 0) {
        const { relativePath } = await saveImageAsWebp(
          imageFile,
          'public/uploads',
          'broadcast',
          { quality: 85, maxWidth: 1920 }
        );
        imagePath = relativePath;
      } else if (imageUrlInput) {
        imagePath = sanitizeWebUrl(imageUrlInput) || '';
      }

      const pdfFile = formData.get('pdf') as File | null;
      const pdfUrlInput = (formData.get('pdfUrl') as string || '').trim();

      if (pdfFile && pdfFile.size > 0) {
        if (pdfFile.name.toLowerCase().endsWith('.pdf') || pdfFile.type === 'application/pdf') {
          const bytes = await pdfFile.arrayBuffer();
          const buffer = Buffer.from(bytes);
          if (hasPdfSignature(buffer)) {
            const timestamp = Date.now();
            const sanitizedName = path.parse(pdfFile.name).name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50);
            const fileName = `notice_${timestamp}_${sanitizedName || 'document'}.pdf`;
            const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'notifications');
            await fs.mkdir(uploadDir, { recursive: true });
            await fs.writeFile(path.join(uploadDir, fileName), buffer);
            pdfPath = `/uploads/notifications/${fileName}`;
          }
        }
      } else if (pdfUrlInput) {
        pdfPath = sanitizeWebUrl(pdfUrlInput, true);
      }
    } else {
      const body = await request.json();
      title = (body.title || '').trim();
      description = (body.description || '').trim();
      startDateStr = (body.startDate || body.date || '').trim();
      endDateStr = (body.endDate || '').trim();
      venue = body.venue ? String(body.venue).trim() : null;
      if (body.tvDuration) {
        const parsedDur = parseInt(String(body.tvDuration), 10);
        if (!isNaN(parsedDur) && parsedDur >= 5 && parsedDur <= 120) {
          tvDuration = parsedDur;
        }
      }
      applyLink = body.apply_link || body.link ? sanitizeWebUrl(body.apply_link || body.link, false) : null;
      pdfPath = body.pdfUrl ? sanitizeWebUrl(body.pdfUrl, true) : null;
      notificationCategory = body.notificationCategory || body.category || 'General';
      imagePath = sanitizeWebUrl(body.image) || '';
      targets = Array.isArray(body.targets) ? body.targets.map((t: string) => String(t).toLowerCase()) : [];
    }

    if (!title) {
      return NextResponse.json({ error: 'Post title is required.' }, { status: 400 });
    }

    if (!targets || targets.length === 0) {
      return NextResponse.json({ error: 'Please select at least one publish destination (Notifications, News, or Events).' }, { status: 400 });
    }

    const broadcastId = randomUUID();
    const now = new Date();
    const eventStartDate = startDateStr ? new Date(startDateStr) : now;
    if (isNaN(eventStartDate.getTime())) {
      return NextResponse.json({ error: 'Invalid start date format.' }, { status: 400 });
    }

    let eventEndDate: Date | null = null;
    if (endDateStr) {
      const parsedEndDate = new Date(endDateStr);
      if (!isNaN(parsedEndDate.getTime())) {
        eventEndDate = parsedEndDate;
      }
    }

    const createdSummary: {
      notificationId?: string;
      newsId?: string;
      eventId?: number;
    } = {};

    const willPublishTv = targets.includes('display') || targets.includes('tv');
    const willPublishEvent = targets.includes('events') || targets.includes('event') || willPublishTv;
    const willPublishNews = targets.includes('news');
    const willPublishNotification = targets.includes('notifications') || targets.includes('notification');

    // 1. Publish to Events if targeted
    if (willPublishEvent) {
      const newEvent = await prisma.event.create({
        data: {
          title,
          description,
          image: imagePath || '/eventssss.jpg',
          startDate: eventStartDate,
          endDate: eventEndDate,
          venue,
          apply_link: applyLink,
          brochure: pdfPath,
          broadcastId,
          broadcastToTv: willPublishTv,
          tvDuration,
        },
        select: { id: true },
      });
      createdSummary.eventId = newEvent.id;
    }

    // 2. Publish to News if targeted
    if (willPublishNews) {
      const newsId = randomUUID();
      const newNews = await prisma.news.create({
        data: {
          id: newsId,
          title,
          description,
          image: imagePath || null,
          date: eventStartDate,
          link: applyLink || pdfPath,
          broadcastId,
        },
        select: { id: true },
      });
      createdSummary.newsId = newNews.id;
    }

    // 3. Publish to Notifications if targeted
    if (willPublishNotification) {
      const notifId = randomUUID();
      // Auto-resolve link if not manually supplied:
      // Priority 1: Link to newly created event (/events/[id])
      // Priority 2: Link to News (/news)
      // Priority 3: Custom manual link
      let notifLink = applyLink;
      if (!notifLink) {
        if (createdSummary.eventId) {
          notifLink = `/events/${createdSummary.eventId}`;
        } else if (createdSummary.newsId) {
          notifLink = '/news';
        }
      }

      // Mutually exclusive: if a PDF flyer/notice is attached, link is null for notification
      if (pdfPath) {
        notifLink = null;
      }

      const notifCategory = notificationCategory || (willPublishEvent ? 'Event' : willPublishNews ? 'News' : 'Notice');

      const newNotification = await prisma.notification.create({
        data: {
          id: notifId,
          title,
          content: description || null,
          category: notifCategory,
          link: notifLink,
          pdfUrl: pdfPath,
          isActive: true,
          broadcastId,
          date: eventStartDate,
        },
        select: { id: true },
      });
      createdSummary.notificationId = newNotification.id;
    }

    revalidatePublicPagesAndTv();

    return NextResponse.json({
      success: true,
      message: `Content published successfully to ${targets.join(', ')}.`,
      broadcastId,
      targets: createdSummary,
    });
  } catch (error: unknown) {
    console.error('Error in multi-target broadcast publish:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to publish broadcast.' },
      { status: 500 }
    );
  }
}
