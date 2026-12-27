import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { revalidatePublicPages } from '@/lib/public-cache';
import { hashPassword } from '@/lib/auth';
import { authenticateAdmin } from '@/lib/api-auth';
import { deleteUploadedFile } from '@/lib/file-security';

const FACULTY_ADMIN_DETAIL_SELECT = {
  id: true,
  name: true,
  email: true,
  mustChangePassword: true,
  designation: true,
  department: true,
  qualification: true,
  room: true,
  phone: true,
  bio: true,
  isActive: true,
  isRetired: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  profile: true,
  documents: true,
  descriptionRecord: true,
  students: {
    orderBy: { createdAt: 'desc' as const },
  },
  projects: {
    orderBy: { createdAt: 'desc' as const },
  },
  publications: {
    orderBy: { publicationDate: 'desc' as const },
  },
} satisfies Prisma.FacultySelect;

// GET /api/admin/faculty/[id] - Fetch full faculty details including profile, docs, description, and students
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await authenticateAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const faculty = await prisma.faculty.findUnique({
      where: { id },
      select: FACULTY_ADMIN_DETAIL_SELECT,
    });

    if (!faculty) {
      return NextResponse.json({ error: 'Faculty record not found' }, { status: 404 });
    }

    return NextResponse.json(faculty);
  } catch (error) {
    console.error('Error fetching faculty record:', error);
    return NextResponse.json({ error: 'Failed to fetch faculty record' }, { status: 500 });
  }
}

// PUT /api/admin/faculty/[id] - Edit basic details, profile links, description, or reset password
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await authenticateAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const {
      name,
      email,
      designation,
      department,
      qualification,
      room,
      phone,
      bio,
      isActive,
      isRetired,
      newPredefinedPassword,
      profiles,
      description,
    } = body;

    const updateData: Prisma.FacultyUpdateInput = {};

    if (name !== undefined) updateData.name = name.trim();
    if (email !== undefined) updateData.email = email.trim().toLowerCase();
    if (designation !== undefined) updateData.designation = designation.trim();
    if (department !== undefined) updateData.department = department.trim();
    if (qualification !== undefined) updateData.qualification = qualification.trim();
    if (room !== undefined) updateData.room = room.trim();
    if (phone !== undefined) updateData.phone = phone.trim();
    if (bio !== undefined) updateData.bio = bio.trim();
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);
    if (isRetired !== undefined) updateData.isRetired = Boolean(isRetired);

    // Reset password if requested by Admin
    if (newPredefinedPassword !== undefined) {
      const cleanPassword = String(newPredefinedPassword).trim();
      if (cleanPassword.length < 12 || cleanPassword.length > 128) {
        return NextResponse.json(
          { error: 'Predefined Password must be between 12 and 128 characters' },
          { status: 400 },
        );
      }
      updateData.password = await hashPassword(cleanPassword);
      updateData.mustChangePassword = true;
    }

    // Update main faculty record
    await prisma.faculty.update({
      where: { id },
      data: updateData,
    });

    // Update or create FacultyProfile if profile data provided
    if (profiles !== undefined || phone !== undefined) {
      await prisma.facultyProfile.upsert({
        where: { facultyId: id },
        update: {
          ...(phone !== undefined ? { phone: phone.trim() } : {}),
          ...(profiles !== undefined ? { profiles } : {}),
        },
        create: {
          facultyId: id,
          phone: phone !== undefined ? phone.trim() : null,
          profiles: profiles || {},
        },
      });
    }

    // Update or create FacultyDescription if description provided
    if (description !== undefined) {
      await prisma.facultyDescription.upsert({
        where: { facultyId: id },
        update: {
          description,
        },
        create: {
          facultyId: id,
          description,
        },
      });
    }

    // Return updated full record
    const fullFaculty = await prisma.faculty.findUnique({
      where: { id },
      select: FACULTY_ADMIN_DETAIL_SELECT,
    });

    revalidatePublicPages();
    return NextResponse.json(fullFaculty);
  } catch (error) {
    console.error('Error updating faculty record:', error);
    return NextResponse.json({ error: 'Failed to update faculty record' }, { status: 500 });
  }
}

// DELETE /api/admin/faculty/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await authenticateAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const existing = await prisma.faculty.findUnique({
      where: { id },
      select: {
        documents: { select: { image: true, cv: true } },
        students: { select: { image: true } },
      },
    });

    await prisma.faculty.delete({
      where: { id },
    });

    if (existing?.documents?.image?.startsWith('/uploads/faculty/')) {
      await deleteUploadedFile(existing.documents.image, 'faculty').catch(() => {});
    }
    if (existing?.documents?.cv?.startsWith('/uploads/faculty/')) {
      await deleteUploadedFile(existing.documents.cv, 'faculty').catch(() => {});
    }
    for (const student of existing?.students ?? []) {
      if (student.image?.startsWith('/uploads/faculty/')) {
        await deleteUploadedFile(student.image, 'faculty').catch(() => {});
      }
    }

    revalidatePublicPages();
    return NextResponse.json({ success: true, message: 'Faculty record deleted successfully' });
  } catch (error) {
    console.error('Error deleting faculty record:', error);
    return NextResponse.json({ error: 'Failed to delete faculty record' }, { status: 500 });
  }
}
