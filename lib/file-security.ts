import fs from 'fs/promises';
import path from 'path';
import { isAllowedImageType, saveImageAsWebp } from '@/lib/image';

const MAX_PROOF_DOCUMENT_SIZE = 10 * 1024 * 1024; // 10 MB

export function hasPdfSignature(buffer: Buffer) {
  return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

export function resolveUploadedFile(relativeWebPath: string, allowedSubdirectory: string) {
  if (!relativeWebPath.startsWith('/') || relativeWebPath.includes('\0')) return null;

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(relativeWebPath.split(/[?#]/, 1)[0]);
  } catch {
    return null;
  }

  const uploadsRoot = path.resolve(process.cwd(), 'public', 'uploads');
  const allowedRoot = path.resolve(uploadsRoot, allowedSubdirectory);
  if (allowedRoot !== uploadsRoot && !allowedRoot.startsWith(`${uploadsRoot}${path.sep}`)) return null;

  const candidate = path.resolve(process.cwd(), 'public', `.${decodedPath}`);
  if (candidate !== allowedRoot && !candidate.startsWith(`${allowedRoot}${path.sep}`)) return null;
  return candidate;
}

export async function deleteUploadedFile(
  relativeWebPath: string | null,
  allowedSubdirectory: string
) {
  if (!relativeWebPath) return;
  const filePath = resolveUploadedFile(relativeWebPath, allowedSubdirectory);
  if (!filePath) return;

  try {
    await fs.unlink(filePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}

/** Validates and stores an alumni proof file as either a verified PDF or compressed WebP image. */
export async function saveAlumniProofDocument(
  file: File
): Promise<{ path?: string; error?: string }> {
  if (file.size > MAX_PROOF_DOCUMENT_SIZE) {
    return { error: 'Proof document exceeds the 10 MB limit.' };
  }

  const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
  if (isPdf) {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    if (!hasPdfSignature(buffer)) {
      return { error: 'Uploaded proof file is not a valid PDF document.' };
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'alumni', 'proofs');
    await fs.mkdir(uploadDir, { recursive: true });
    const sanitizedName = path
      .parse(file.name)
      .name.replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    const fileName = `proof_${Date.now()}_${sanitizedName || 'doc'}.pdf`;
    await fs.writeFile(path.join(uploadDir, fileName), buffer);
    return { path: `/uploads/alumni/proofs/${fileName}` };
  }

  if (isAllowedImageType(file.type || file.name)) {
    const saved = await saveImageAsWebp(file, 'public/uploads/alumni/proofs', 'proof_doc', {
      maxWidth: 1600,
      maxHeight: 1600,
      quality: 85,
    });
    return { path: saved.relativePath };
  }

  return { error: 'Invalid proof format. Only PDF, JPG, PNG, and WebP files are allowed.' };
}
