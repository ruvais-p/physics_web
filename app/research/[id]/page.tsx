import Link from 'next/link';
import { notFound } from 'next/navigation';
import Hero from '@/components/Hero';
import FacultyCard from '@/components/FacultyCard';
import PhotoGallerySection, { type PublicGalleryImage } from '@/components/PhotoGallerySection';
import {
  FlaskConical,
  Users,
  ArrowLeft,
  FileText,
  GraduationCap,
} from 'lucide-react';
import type { FacultyMember, Scholar } from '@/lib/data';
import { prisma } from '@/lib/public-prisma';
import { renderMarkdownText } from '@/lib/markdown';

export const revalidate = 300;

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  try {
    const labs = await prisma.researchLab.findMany({ select: { id: true } });
    return labs.map((lab) => ({ id: lab.id }));
  } catch (error) {
    console.error('Failed to generate research lab routes:', error);
    return [];
  }
}

interface FacultyAssociated {
  id: string;
  name: string;
  email?: string;
  designation?: string | null;
  department?: string | null;
  qualification?: string | null;
  room?: string | null;
  image?: string | null;
  documents?: { image?: string | null } | null;
}

interface ScholarAssociated {
  uid: string;
  name: string;
  description?: string | null;
  image?: string | null;
  createdAt: Date;
  expiryDate?: Date | null;
  faculty?: {
    name: string;
  } | null;
}

interface LabDetailData {
  id: string;
  name: string;
  category?: string | null;
  description: string;
  image?: string | null;
  faculties?: FacultyAssociated[];
  students?: ScholarAssociated[];
  images?: PublicGalleryImage[];
}

function renderMarkdown(md: string) {
  return renderMarkdownText(md, 'No laboratory description available yet.');
}

export default async function ResearchLabDetailPage({ params }: PageProps) {
  const { id } = await params;
  let lab: LabDetailData | null = null;

  try {
    lab = await prisma.researchLab.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        category: true,
        description: true,
        image: true,
        faculties: {
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            email: true,
            designation: true,
            department: true,
            bio: true,
            documents: { select: { image: true } },
          },
        },
        students: {
          select: {
            uid: true,
            name: true,
            description: true,
            image: true,
            createdAt: true,
            expiryDate: true,
            faculty: {
              select: {
                name: true,
              },
            },
          },
        },
        images: {
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            imagePath: true,
            sortOrder: true,
            caption: true,
          },
        },
      },
    });
  } catch (error) {
    console.error('Failed to fetch research lab details:', error);
  }

  if (!lab) {
    notFound();
  }

  const faculties = lab.faculties || [];
  const now = new Date();
  const scholars: Scholar[] = (lab.students || [])
    .filter((student) => {
      if (!student.expiryDate) return true;
      const exp = new Date(student.expiryDate);
      exp.setHours(23, 59, 59, 999);
      return exp >= now;
    })
    .map((student) => ({
      id: student.uid,
      name: student.name,
      supervisor: student.faculty?.name || 'Department Faculty',
      topic: student.description || '',
      joiningYear: student.createdAt ? new Date(student.createdAt).getFullYear() : undefined,
      image: student.image || '/faculty.png',
      expiryDate: student.expiryDate ? new Date(student.expiryDate).toISOString().slice(0, 10) : null,
      type: 'scholar' as const,
    }));

  const totalMembers = faculties.length + scholars.length;
  const heroImage = lab.image || 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&q=80';

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-20">
      {/* Hero Header matching main About & Events design with center-aligned text */}
      <Hero
        title={lab.name}
        badge="HOME > RESEARCH"
        subtitle=""
        bgImage={heroImage}
        align="center"
      />

      {/* Main Content Area */}
      <section className="max-w-7xl mx-auto px-6 sm:px-12 lg:px-16 mt-10 sm:mt-12 space-y-10">
        
        {/* 1. Category / Domain Info Strip (Displayed Under the Hero Image) */}
        {lab.category && (
          <div className="flex flex-wrap items-center justify-start gap-y-4 gap-x-8 sm:gap-x-12 pb-8 border-b border-slate-200 text-slate-700 font-sans">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-oxford/10 text-oxford flex items-center justify-center shrink-0">
                <FlaskConical className="w-5 h-5 text-oxford" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Domain / Field</span>
                <span className="text-base sm:text-lg font-bold text-oxford">{lab.category}</span>
              </div>
            </div>
          </div>
        )}

        {/* 2. Main Content Container */}
        <div className="space-y-12 max-w-5xl">
          
          {/* Description of the Laboratory (Structured Markdown Content) */}
          <div className="space-y-6 pb-12 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-oxford" />
              <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-oxford">
                About the Laboratory
              </h2>
            </div>

            <div className="text-slate-700 leading-relaxed font-sans">
              {renderMarkdown(lab.description || '')}
            </div>
          </div>

          {/* Laboratory Photo Gallery */}
          <PhotoGallerySection
            title="Laboratory Photo Gallery"
            itemTitle={lab.name}
            images={lab.images}
          />

          {/* Members (Faculty & Scholars) */}
          {totalMembers > 0 && (
            <div className="space-y-10">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
                <Users className="w-6 h-6 text-oxford" />
                <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-oxford">
                  Members
                </h2>
              </div>

              {/* Faculty In-Charge */}
              {faculties.length > 0 && (
                <div className="space-y-6">
                  {scholars.length > 0 && (
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg sm:text-xl font-bold font-serif text-oxford">
                        Faculty In-Charge
                      </h3>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 sm:gap-6 font-sans">
                    {faculties.map((fac) => {
                      const person: FacultyMember = {
                        id: fac.id,
                        name: fac.name,
                        designation: fac.designation || 'Faculty Member',
                        qualification: fac.qualification || 'Ph.D.',
                        email: fac.email || '',
                        phone: '',
                        room: fac.room || '',
                        researchFocus: [],
                        bio: '',
                        publicationsCount: 0,
                        citations: 0,
                        image: fac.documents?.image || fac.image || '/faculty.png',
                        type: 'faculty',
                      };

                      return (
                        <Link key={fac.id} href={`/people/${fac.id}`} className="block h-full">
                          <FacultyCard person={person} compact />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Research Scholars */}
              {scholars.length > 0 && (
                <div className="space-y-6 pt-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg sm:text-xl font-bold font-serif text-oxford flex items-center gap-2">
                      <GraduationCap className="w-5 h-5 text-oxford" />
                      <span>Research Scholars</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 sm:gap-6 font-sans">
                    {scholars.map((sch) => (
                      <div key={sch.id} className="block h-full">
                        <FacultyCard person={sch} compact />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Back to All Research Laboratories */}
          <div className="pt-8 border-t border-slate-200 flex items-center justify-start font-sans">
            <Link
              href="/research"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-[#002147] text-[#002147] hover:text-white border border-slate-200 hover:border-[#002147] text-sm font-semibold shadow-xs transition-all duration-200 group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              <span>View All Research Laboratories</span>
            </Link>
          </div>

        </div>
      </section>
    </div>
  );
}
