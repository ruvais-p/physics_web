import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/api-auth';
import { saveImageAsWebp, isAllowedImageType } from '@/lib/image';
import { deleteUploadedFile } from '@/lib/file-security';
import { sanitizeWebUrl } from '@/lib/url-security';
import { revalidatePublicPages } from '@/lib/public-cache';

export type GalleryEntityType = 'research' | 'facilities' | 'centres';

export interface EntityGalleryRecord {
  id: number;
  entityId: string;
  imagePath: string;
  sortOrder: number;
  caption: string | null;
  createdAt: Date;
}

const MAX_PHOTOS = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

interface RawImageRow {
  id: number;
  imagePath: string;
  sortOrder: number;
  caption: string | null;
  createdAt: Date;
  labId?: string;
  facilityId?: string;
  centreId?: string;
}

interface ImageItemInput {
  imagePath: string;
  caption: string | null;
  sortOrder: number;
}

interface EntityConfig {
  label: string;
  uploadSubdir: string;
  filenamePrefix: string;
  exists: (id: string) => Promise<boolean>;
  list: (id: string) => Promise<RawImageRow[]>;
  getLastSortOrder: (id: string) => Promise<number>;
  createMany: (entityId: string, items: ImageItemInput[]) => Promise<RawImageRow[]>;
  findById: (imageId: number) => Promise<RawImageRow | null>;
  updateById: (
    imageId: number,
    data: { imagePath?: string; caption?: string | null }
  ) => Promise<RawImageRow>;
  deleteById: (imageId: number) => Promise<void>;
}

function toRecord(row: RawImageRow): EntityGalleryRecord {
  return {
    id: row.id,
    entityId: row.labId ?? row.facilityId ?? row.centreId ?? '',
    imagePath: row.imagePath,
    sortOrder: row.sortOrder,
    caption: row.caption,
    createdAt: row.createdAt,
  };
}

function parsePositiveInt(raw: string): number | null {
  if (!/^\d+$/.test(raw.trim())) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function isUploadedFile(value: FormDataEntryValue): value is File {
  return typeof value === 'object' && value !== null && 'arrayBuffer' in value && value.size > 0;
}

function validateImageFile(file: File): string | null {
  if (file.size > MAX_FILE_SIZE) {
    return `File ${file.name} exceeds maximum 10MB size limit.`;
  }
  if (!isAllowedImageType(file.type || file.name)) {
    return `File ${file.name} is not a supported image format.`;
  }
  return null;
}

function parseImageUrlOrError(rawUrl: string): { url?: string; error?: string } {
  const sanitized = sanitizeWebUrl(rawUrl.trim());
  if (!sanitized) {
    return { error: 'Image URL must use http, https, or a local path.' };
  }
  return { url: sanitized };
}

function getConfig(type: GalleryEntityType): EntityConfig {
  switch (type) {
    case 'research':
      return {
        label: 'Research laboratory',
        uploadSubdir: 'research-labs',
        filenamePrefix: 'lab_gallery',
        exists: async (id) =>
          Boolean(await prisma.researchLab.findUnique({ where: { id }, select: { id: true } })),
        list: (id) =>
          prisma.researchLabImage.findMany({ where: { labId: id }, orderBy: { sortOrder: 'asc' } }),
        getLastSortOrder: async (id) =>
          (
            await prisma.researchLabImage.findFirst({
              where: { labId: id },
              orderBy: { sortOrder: 'desc' },
              select: { sortOrder: true },
            })
          )?.sortOrder ?? 0,
        createMany: (id, items) =>
          prisma.$transaction(
            items.map((item) => prisma.researchLabImage.create({ data: { labId: id, ...item } }))
          ),
        findById: (imageId) => prisma.researchLabImage.findUnique({ where: { id: imageId } }),
        updateById: (imageId, data) =>
          prisma.researchLabImage.update({ where: { id: imageId }, data }),
        deleteById: async (imageId) => {
          await prisma.researchLabImage.delete({ where: { id: imageId } });
        },
      };

    case 'facilities':
      return {
        label: 'Facility',
        uploadSubdir: 'facilities',
        filenamePrefix: 'facility_gallery',
        exists: async (id) =>
          Boolean(await prisma.facility.findUnique({ where: { id }, select: { id: true } })),
        list: (id) =>
          prisma.facilityImage.findMany({
            where: { facilityId: id },
            orderBy: { sortOrder: 'asc' },
          }),
        getLastSortOrder: async (id) =>
          (
            await prisma.facilityImage.findFirst({
              where: { facilityId: id },
              orderBy: { sortOrder: 'desc' },
              select: { sortOrder: true },
            })
          )?.sortOrder ?? 0,
        createMany: (id, items) =>
          prisma.$transaction(
            items.map((item) => prisma.facilityImage.create({ data: { facilityId: id, ...item } }))
          ),
        findById: (imageId) => prisma.facilityImage.findUnique({ where: { id: imageId } }),
        updateById: (imageId, data) =>
          prisma.facilityImage.update({ where: { id: imageId }, data }),
        deleteById: async (imageId) => {
          await prisma.facilityImage.delete({ where: { id: imageId } });
        },
      };

    case 'centres':
      return {
        label: 'Associated centre',
        uploadSubdir: 'centres',
        filenamePrefix: 'centre_gallery',
        exists: async (id) =>
          Boolean(await prisma.associatedCentre.findUnique({ where: { id }, select: { id: true } })),
        list: (id) =>
          prisma.associatedCentreImage.findMany({
            where: { centreId: id },
            orderBy: { sortOrder: 'asc' },
          }),
        getLastSortOrder: async (id) =>
          (
            await prisma.associatedCentreImage.findFirst({
              where: { centreId: id },
              orderBy: { sortOrder: 'desc' },
              select: { sortOrder: true },
            })
          )?.sortOrder ?? 0,
        createMany: (id, items) =>
          prisma.$transaction(
            items.map((item) =>
              prisma.associatedCentreImage.create({ data: { centreId: id, ...item } })
            )
          ),
        findById: (imageId) => prisma.associatedCentreImage.findUnique({ where: { id: imageId } }),
        updateById: (imageId, data) =>
          prisma.associatedCentreImage.update({ where: { id: imageId }, data }),
        deleteById: async (imageId) => {
          await prisma.associatedCentreImage.delete({ where: { id: imageId } });
        },
      };
  }
}

export async function handleGetEntityImages(type: GalleryEntityType, entityId: string) {
  try {
    const rows = await getConfig(type).list(entityId);
    return NextResponse.json(rows.map(toRecord));
  } catch (error) {
    console.error(`Error fetching ${type} gallery images:`, error);
    return NextResponse.json({ error: 'Failed to fetch gallery images' }, { status: 500 });
  }
}

export async function handlePostEntityImages(
  type: GalleryEntityType,
  entityId: string,
  request: Request
) {
  const user = await getAdminSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized. Admin session required.' }, { status: 401 });
  }

  try {
    const config = getConfig(type);
    if (!(await config.exists(entityId))) {
      return NextResponse.json({ error: `${config.label} not found` }, { status: 404 });
    }

    const currentCount = (await config.list(entityId)).length;
    const contentType = request.headers.get('content-type') || '';
    const itemsToCreate: { imagePath: string; caption: string | null }[] = [];

    const uploadedPaths: string[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const files = [
        ...formData.getAll('images'),
        ...formData.getAll('images[]'),
        ...formData.getAll('image'),
      ].filter(isUploadedFile);
      const urls = [
        ...formData.getAll('imageUrls'),
        ...formData.getAll('imageUrl'),
      ].filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
      const rawCaptions = [...formData.getAll('captions'), ...formData.getAll('captions[]')];

      if (currentCount + files.length + urls.length > MAX_PHOTOS) {
        return NextResponse.json(
          {
            error: `Gallery limit exceeded! Maximum ${MAX_PHOTOS} photos allowed. Currently has ${currentCount} photo(s).`,
          },
          { status: 400 }
        );
      }

      // Validate all files & URLs before writing anything to disk
      for (const file of files) {
        const fileError = validateImageFile(file);
        if (fileError) {
          return NextResponse.json({ error: fileError }, { status: 400 });
        }
      }

      const validatedUrls: string[] = [];
      for (const url of urls) {
        const parsed = parseImageUrlOrError(url);
        if (parsed.error || !parsed.url) {
          return NextResponse.json({ error: parsed.error }, { status: 400 });
        }
        validatedUrls.push(parsed.url);
      }

      const uploadDir = `public/uploads/${config.uploadSubdir}`;
      try {
        for (let i = 0; i < files.length; i++) {
          const { relativePath } = await saveImageAsWebp(
            files[i],
            uploadDir,
            `${config.filenamePrefix}_${entityId.slice(0, 8)}_${i}_${randomUUID().slice(0, 6)}`,
            { quality: 85, maxWidth: 1920 }
          );
          uploadedPaths.push(relativePath);
          const captionEntry = rawCaptions[i];
          itemsToCreate.push({
            imagePath: relativePath,
            caption: (typeof captionEntry === 'string' ? captionEntry.trim() : '') || null,
          });
        }
      } catch (writeErr) {
        for (const p of uploadedPaths) {
          await deleteUploadedFile(p, config.uploadSubdir).catch(() => {});
        }
        throw writeErr;
      }

      for (let j = 0; j < validatedUrls.length; j++) {
        const captionEntry = rawCaptions[files.length + j];
        itemsToCreate.push({
          imagePath: validatedUrls[j],
          caption: (typeof captionEntry === 'string' ? captionEntry.trim() : '') || null,
        });
      }
    } else {
      const body = await request.json();
      const urls: string[] = Array.isArray(body.imageUrls)
        ? body.imageUrls.filter((u: unknown): u is string => typeof u === 'string' && u.trim().length > 0)
        : [];
      const bodyCaptions: unknown[] = Array.isArray(body.captions) ? body.captions : [];

      if (currentCount + urls.length > MAX_PHOTOS) {
        return NextResponse.json(
          {
            error: `Gallery limit exceeded! Maximum ${MAX_PHOTOS} photos allowed. Currently has ${currentCount} photo(s).`,
          },
          { status: 400 }
        );
      }

      for (let idx = 0; idx < urls.length; idx++) {
        const parsed = parseImageUrlOrError(urls[idx]);
        if (parsed.error || !parsed.url) {
          return NextResponse.json({ error: parsed.error }, { status: 400 });
        }
        const captionEntry = bodyCaptions[idx];
        itemsToCreate.push({
          imagePath: parsed.url,
          caption: (typeof captionEntry === 'string' ? captionEntry.trim() : '') || null,
        });
      }
    }

    if (itemsToCreate.length === 0) {
      return NextResponse.json(
        { error: 'No valid image files or URLs provided for upload.' },
        { status: 400 }
      );
    }

    const startOrder = (await config.getLastSortOrder(entityId)) + 1;
    let createdRows;
    try {
      createdRows = await config.createMany(
        entityId,
        itemsToCreate.map((item, idx) => ({ ...item, sortOrder: startOrder + idx }))
      );
    } catch (dbErr) {
      for (const p of uploadedPaths) {
        await deleteUploadedFile(p, config.uploadSubdir).catch(() => {});
      }
      throw dbErr;
    }

    revalidatePublicPages();
    return NextResponse.json(createdRows.map(toRecord), { status: 201 });
  } catch (error) {
    console.error(`Error uploading ${type} gallery images:`, error);
    return NextResponse.json({ error: 'Failed to upload gallery images' }, { status: 500 });
  }
}

export async function handleUpdateEntityImage(
  type: GalleryEntityType,
  imageIdRaw: string,
  request: Request
) {
  const user = await getAdminSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized. Admin session required.' }, { status: 401 });
  }

  try {
    const imageId = parsePositiveInt(imageIdRaw);
    if (!imageId) {
      return NextResponse.json({ error: 'Invalid image ID' }, { status: 400 });
    }

    const config = getConfig(type);
    const existingRow = await config.findById(imageId);
    if (!existingRow) {
      return NextResponse.json({ error: 'Gallery image not found' }, { status: 404 });
    }
    const existingImage = toRecord(existingRow);

    const contentType = request.headers.get('content-type') || '';
    let newImagePath = '';
    let hasCaptionUpdate = false;
    let newCaption: string | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const fileEntry = formData.get('image');
      const file = fileEntry && isUploadedFile(fileEntry) ? fileEntry : null;
      const imageUrlEntry = formData.get('imageUrl');
      const imageUrlInput = typeof imageUrlEntry === 'string' ? imageUrlEntry.trim() : '';

      if (file) {
        const fileError = validateImageFile(file);
        if (fileError) {
          return NextResponse.json({ error: fileError }, { status: 400 });
        }

        const { relativePath } = await saveImageAsWebp(
          file,
          `public/uploads/${config.uploadSubdir}`,
          `${config.filenamePrefix}_${existingImage.entityId.slice(0, 8)}_${randomUUID().slice(0, 6)}`,
          { quality: 85, maxWidth: 1920 }
        );
        newImagePath = relativePath;
      } else if (imageUrlInput) {
        const parsed = parseImageUrlOrError(imageUrlInput);
        if (parsed.error || !parsed.url) {
          return NextResponse.json({ error: parsed.error }, { status: 400 });
        }
        newImagePath = parsed.url;
      }

      if (formData.has('caption')) {
        hasCaptionUpdate = true;
        const capEntry = formData.get('caption');
        newCaption = (typeof capEntry === 'string' ? capEntry.trim() : '') || null;
      }
    } else {
      const body = await request.json();
      if (typeof body.imageUrl === 'string' && body.imageUrl.trim()) {
        const parsed = parseImageUrlOrError(body.imageUrl);
        if (parsed.error || !parsed.url) {
          return NextResponse.json({ error: parsed.error }, { status: 400 });
        }
        newImagePath = parsed.url;
      }
      if (body.caption !== undefined) {
        hasCaptionUpdate = true;
        newCaption = (typeof body.caption === 'string' ? body.caption.trim() : '') || null;
      }
    }

    if (!newImagePath && !hasCaptionUpdate) {
      return NextResponse.json(
        { error: 'Replacement image file, URL, or caption is required' },
        { status: 400 }
      );
    }

    if (newImagePath && existingImage.imagePath.startsWith(`/uploads/${config.uploadSubdir}/`)) {
      await deleteUploadedFile(existingImage.imagePath, config.uploadSubdir).catch(() => {
        console.warn('Could not delete old gallery file:', existingImage.imagePath);
      });
    }

    const updateData: { imagePath?: string; caption?: string | null } = {};
    if (newImagePath) updateData.imagePath = newImagePath;
    if (hasCaptionUpdate) updateData.caption = newCaption;

    const updated = toRecord(await config.updateById(imageId, updateData));
    revalidatePublicPages();
    return NextResponse.json(updated);
  } catch (error) {
    console.error(`Error updating ${type} gallery image:`, error);
    return NextResponse.json({ error: 'Failed to update gallery image' }, { status: 500 });
  }
}

export async function handleDeleteEntityImage(type: GalleryEntityType, imageIdRaw: string) {
  const user = await getAdminSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized. Admin session required.' }, { status: 401 });
  }

  try {
    const imageId = parsePositiveInt(imageIdRaw);
    if (!imageId) {
      return NextResponse.json({ error: 'Invalid image ID' }, { status: 400 });
    }

    const config = getConfig(type);
    const existingRow = await config.findById(imageId);
    if (!existingRow) {
      return NextResponse.json({ error: 'Gallery image not found' }, { status: 404 });
    }

    if (existingRow.imagePath.startsWith(`/uploads/${config.uploadSubdir}/`)) {
      await deleteUploadedFile(existingRow.imagePath, config.uploadSubdir).catch(() => {
        console.warn('Gallery file removal warning:', existingRow.imagePath);
      });
    }

    await config.deleteById(imageId);
    revalidatePublicPages();
    return NextResponse.json({ success: true, message: 'Gallery image deleted successfully' });
  } catch (error) {
    console.error(`Error deleting ${type} gallery image:`, error);
    return NextResponse.json({ error: 'Failed to delete gallery image' }, { status: 500 });
  }
}

export async function cleanupEntityGalleryFiles(type: GalleryEntityType, entityId: string) {
  const config = getConfig(type);
  const rows = await config.list(entityId);
  for (const img of rows) {
    if (img.imagePath.startsWith(`/uploads/${config.uploadSubdir}/`)) {
      await deleteUploadedFile(img.imagePath, config.uploadSubdir).catch(() => {});
    }
  }
}
