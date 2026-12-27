import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { saveImageAsWebp, isAllowedImageType } from '@/lib/image';
import { revalidatePublicPages } from '@/lib/public-cache';
import { deleteUploadedFile, saveAlumniProofDocument } from '@/lib/file-security';
import { parseOptionalWebUrl } from '@/lib/url-security';

// PUT /api/admin/alumni/programs/[id] - Update a sponsored program
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const existing = await prisma.alumniSponsoredProgram.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Sponsored program not found' }, { status: 404 });
    }

    const contentType = request.headers.get('content-type') || '';
    let programName = existing.programName;
    let nature = existing.nature;
    let date = existing.date;
    let sponsor = existing.sponsor;
    let desc = existing.desc;
    let photoPath = existing.photo;
    let proofPath = existing.proofUrl;
    let isRecurring = existing.isRecurring;
    let sortOrder = existing.sortOrder;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      if (formData.has('programName')) programName = (formData.get('programName') as string || '').trim();
      if (formData.has('nature')) nature = (formData.get('nature') as string || 'Award').trim();
      if (formData.has('date')) date = (formData.get('date') as string || '').trim();
      if (formData.has('sponsor')) sponsor = (formData.get('sponsor') as string || '').trim() || null;
      if (formData.has('desc')) desc = (formData.get('desc') as string || '').trim();

      if (formData.has('isRecurring')) {
        const recurringVal = formData.get('isRecurring');
        isRecurring = recurringVal === 'true' || recurringVal === '1' || recurringVal === 'on';
      }

      if (formData.has('sortOrder')) {
        const sortVal = formData.get('sortOrder');
        sortOrder = parseInt(sortVal as string, 10) || 0;
      }

      const photoFile = formData.get('photo') as File | null;
      const removePhoto = formData.get('removePhoto') === 'true';

      if (photoFile && photoFile.size > 0) {
        if (!isAllowedImageType(photoFile.type || photoFile.name)) {
          return NextResponse.json(
            { error: 'Invalid photo format. Supported formats: JPG, PNG, WebP.' },
            { status: 400 }
          );
        }
        const saved = await saveImageAsWebp(photoFile, 'public/uploads/alumni', 'program_photo', {
          maxWidth: 1200,
          maxHeight: 900,
          quality: 85,
        });
        photoPath = saved.relativePath;
      } else if (removePhoto) {
        photoPath = null;
      } else if (formData.has('photoUrl')) {
        const photoUrlInput = (formData.get('photoUrl') as string || '').trim();
        if (photoUrlInput === '' || photoUrlInput === 'null') {
          photoPath = null;
        } else {
          const parsedPhoto = parseOptionalWebUrl(photoUrlInput, 'Photo URL', true);
          if (parsedPhoto.error) {
            return NextResponse.json({ error: parsedPhoto.error }, { status: 400 });
          }
          photoPath = parsedPhoto.url;
        }
      }

      const proofFile = formData.get('proofFile') as File | null;
      const removeProof = formData.get('removeProof') === 'true';

      if (proofFile && proofFile.size > 0) {
        const savedProof = await saveAlumniProofDocument(proofFile);
        if (savedProof.error) {
          return NextResponse.json({ error: savedProof.error }, { status: 400 });
        }
        proofPath = savedProof.path ?? null;
      } else if (removeProof) {
        proofPath = null;
      } else if (formData.has('proofUrl')) {
        const proofUrlInput = (formData.get('proofUrl') as string || '').trim();
        if (proofUrlInput === '' || proofUrlInput === 'null') {
          proofPath = null;
        } else {
          const parsedProof = parseOptionalWebUrl(proofUrlInput, 'Proof URL', true);
          if (parsedProof.error) {
            return NextResponse.json({ error: parsedProof.error }, { status: 400 });
          }
          proofPath = parsedProof.url;
        }
      }
    } else {
      const body = await request.json();
      if (body.programName !== undefined) programName = (body.programName || '').trim();
      if (body.nature !== undefined) nature = (body.nature || 'Award').trim();
      if (body.date !== undefined) date = (body.date || '').trim();
      if (body.sponsor !== undefined) sponsor = (body.sponsor || '').trim() || null;
      if (body.desc !== undefined) desc = (body.desc || '').trim();
      if (body.photo !== undefined) {
        const parsedPhoto = parseOptionalWebUrl(body.photo, 'Photo URL', true);
        if (parsedPhoto.error) {
          return NextResponse.json({ error: parsedPhoto.error }, { status: 400 });
        }
        photoPath = parsedPhoto.url;
      }
      if (body.proofUrl !== undefined) {
        const parsedProof = parseOptionalWebUrl(body.proofUrl, 'Proof URL', true);
        if (parsedProof.error) {
          return NextResponse.json({ error: parsedProof.error }, { status: 400 });
        }
        proofPath = parsedProof.url;
      }
      if (body.isRecurring !== undefined) isRecurring = Boolean(body.isRecurring);
      if (body.sortOrder !== undefined) sortOrder = parseInt(body.sortOrder, 10) || 0;
    }

    if (!programName) {
      return NextResponse.json({ error: 'Name of the program is required' }, { status: 400 });
    }
    if (!nature) {
      return NextResponse.json({ error: 'Nature of program is required' }, { status: 400 });
    }
    if (!date) {
      return NextResponse.json({ error: 'Date is required' }, { status: 400 });
    }
    if (!desc) {
      return NextResponse.json({ error: 'Description is required' }, { status: 400 });
    }

    const updated = await prisma.alumniSponsoredProgram.update({
      where: { id },
      data: {
        programName,
        nature,
        date,
        sponsor,
        desc,
        photo: photoPath,
        proofUrl: proofPath,
        isRecurring,
        sortOrder,
      },
    });

    if (existing.photo && existing.photo !== photoPath && existing.photo.startsWith('/uploads/alumni/')) {
      await deleteUploadedFile(existing.photo, 'alumni').catch(() => {});
    }
    if (existing.proofUrl && existing.proofUrl !== proofPath && existing.proofUrl.startsWith('/uploads/alumni/')) {
      await deleteUploadedFile(existing.proofUrl, 'alumni').catch(() => {});
    }

    revalidatePublicPages();

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Failed to update sponsored program:', error);
    return NextResponse.json({ error: 'Failed to update sponsored program' }, { status: 500 });
  }
}

// DELETE /api/admin/alumni/programs/[id] - Delete a sponsored program
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const existing = await prisma.alumniSponsoredProgram.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Sponsored program not found' }, { status: 404 });
    }

    await prisma.alumniSponsoredProgram.delete({
      where: { id },
    });

    if (existing.photo && existing.photo.startsWith('/uploads/alumni/')) {
      await deleteUploadedFile(existing.photo, 'alumni').catch(() => {});
    }
    if (existing.proofUrl && existing.proofUrl.startsWith('/uploads/alumni/')) {
      await deleteUploadedFile(existing.proofUrl, 'alumni').catch(() => {});
    }

    revalidatePublicPages();

    return NextResponse.json({ success: true, message: 'Sponsored program deleted successfully' });
  } catch (error) {
    console.error('Failed to delete sponsored program:', error);
    return NextResponse.json({ error: 'Failed to delete sponsored program' }, { status: 500 });
  }
}
