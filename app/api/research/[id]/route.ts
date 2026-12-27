import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { saveImageAsWebp, isAllowedImageType } from '@/lib/image';
import { sanitizeWebUrl } from '@/lib/url-security';
import { revalidatePublicPages } from '@/lib/public-cache';
import { cleanupEntityGalleryFiles } from '@/lib/entity-gallery';
import { filterActiveEntityStudents } from '@/lib/people';
import { deleteUploadedFile } from '@/lib/file-security';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
const LAB_IMAGES_DIR = path.join(process.cwd(), 'public', 'uploads', 'research-labs');

async function ensureDirExists() {
  await fs.mkdir(LAB_IMAGES_DIR, { recursive: true });
}

async function verifyAnyUserToken() {
  return getAdminSession();
}

// GET /api/research/[id] (Public)
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const lab = await prisma.researchLab.findUnique({
      where: { id },
      include: {
        faculties: {
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            email: true,
            designation: true,
            department: true,
            bio: true,
            documents: {
              select: {
                image: true,
              },
            },
          },
        },
        students: {
          where: { faculty: { isActive: true } },
          select: {
            uid: true,
            name: true,
            description: true,
            image: true,
            expiryDate: true,
            faculty: {
              select: {
                name: true,
              },
            },
          },
        },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!lab) {
      return NextResponse.json({ error: 'Research laboratory not found' }, { status: 404 });
    }

    return NextResponse.json({
      ...lab,
      students: filterActiveEntityStudents(lab.students),
    });
  } catch (error) {
    console.error('GET /api/research/[id] error:', error);
    return NextResponse.json({ error: 'Failed to fetch research laboratory details' }, { status: 500 });
  }
}

// PUT /api/research/[id] (Admin only)
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyAnyUserToken();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const existingLab = await prisma.researchLab.findUnique({ where: { id } });

    if (!existingLab) {
      return NextResponse.json({ error: 'Research laboratory not found' }, { status: 404 });
    }

    await ensureDirExists();

    const formData = await request.formData();
    const name = formData.get('name') as string | null;
    const category = formData.get('category') as string | null;
    const description = formData.get('description') as string | null;
    const imageUrlInput = formData.get('imageUrl') as string | null;
    const imageFile = formData.get('image') as File | null;
    const facultyIdsStr = formData.get('facultyIds') as string | null;
    const studentIdsStr = formData.get('studentIds') as string | null;

    let newImagePath = existingLab.image;

    if (imageUrlInput && imageUrlInput.trim() !== '') {
      const safeImageUrl = sanitizeWebUrl(imageUrlInput);
      if (!safeImageUrl) {
        return NextResponse.json({ error: 'Image URL must use http, https, or a local path.' }, { status: 400 });
      }
      newImagePath = safeImageUrl;
    }

    if (imageFile && imageFile.size > 0) {
      if (!isAllowedImageType(imageFile.type) && !isAllowedImageType(imageFile.name)) {
        return NextResponse.json(
          { error: 'Invalid image format. Supported formats are JPG, PNG, and WebP.' },
          { status: 400 }
        );
      }

      if (imageFile.size > MAX_IMAGE_SIZE) {
        return NextResponse.json(
          { error: 'Image size exceeds maximum limit of 10 MB.' },
          { status: 400 }
        );
      }

      const { relativePath } = await saveImageAsWebp(
        imageFile,
        LAB_IMAGES_DIR,
        `lab_${id}`,
        { quality: 85, maxWidth: 1920 }
      );

      newImagePath = relativePath;
    }

    const facultyIds: string[] | null = facultyIdsStr !== null ? (JSON.parse(facultyIdsStr) as string[]) : null;
    const studentIds: string[] | null = studentIdsStr !== null ? (JSON.parse(studentIdsStr) as string[]) : null;

    const updatedLab = await prisma.researchLab.update({
      where: { id },
      data: {
        name: name ? name.trim() : existingLab.name,
        category: category ? category.trim() : existingLab.category,
        description: description ? description.trim() : existingLab.description,
        image: newImagePath,
        ...(facultyIds !== null && {
          faculties: {
            set: facultyIds.map((fId) => ({ id: fId })),
          },
        }),
        ...(studentIds !== null && {
          students: {
            set: studentIds.map((sId) => ({ uid: sId })),
          },
        }),
      },
      include: {
        faculties: {
          select: {
            id: true,
            name: true,
            email: true,
            designation: true,
            documents: { select: { image: true } },
          },
        },
        students: {
          select: {
            uid: true,
            name: true,
            description: true,
            image: true,
            faculty: { select: { name: true } },
          },
        },
      },
    });

    if (existingLab.image && existingLab.image !== newImagePath && existingLab.image.startsWith('/uploads/research-labs/')) {
      await deleteUploadedFile(existingLab.image, 'research-labs').catch(() => {});
    }

    revalidatePublicPages();
    return NextResponse.json({ success: true, lab: updatedLab });
  } catch (error) {
    console.error('PUT /api/research/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update research laboratory' }, { status: 500 });
  }
}

// DELETE /api/research/[id] (Admin only)
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyAnyUserToken();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const existingLab = await prisma.researchLab.findUnique({ where: { id } });

    if (!existingLab) {
      return NextResponse.json({ error: 'Research laboratory not found' }, { status: 404 });
    }

    if (existingLab.image?.startsWith('/uploads/research-labs/')) {
      await deleteUploadedFile(existingLab.image, 'research-labs').catch(() => {});
    }
    await cleanupEntityGalleryFiles('research', id);
    await prisma.researchLab.delete({ where: { id } });

    revalidatePublicPages();
    return NextResponse.json({ success: true, message: 'Research laboratory deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/research/[id] error:', error);
    return NextResponse.json({ error: 'Failed to delete research laboratory' }, { status: 500 });
  }
}
