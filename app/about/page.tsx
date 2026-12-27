import AboutPageClient from '@/components/AboutPageClient';
import { prisma, previewWithoutDatabase } from '@/lib/public-prisma';
import { getPageHero } from '@/lib/page-hero';

export const revalidate = 300;

const DEFAULT_CONTENT = `The Department of Physics was founded in 1963 as a department of the University of Kerala at Ernakulam, and later became a constituent department of Cochin University of Science and Technology (CUSAT) upon its establishment in 1971.

Over the last six decades, the department has grown into a major hub for physical science research in South India, securing DST-FIST, UGC-SAP, and DAE-BRNS assistance. Today, our research laboratories house sophisticated analytical tools such as FE-SEM, XRD, micro-Raman, and low-temperature VSM systems.

The department has pioneered research in magnetic nanocomposites, quantum optics, thin film photovoltaics, and theoretical cosmology. We have successfully completed numerous research projects sponsored by national agencies including DST, UGC, DAE, CSIR, and ISRO.`;

async function getDepartmentCounts() {
  if (previewWithoutDatabase) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [labs, centres, faculty, staff, scholars, announcements] = await Promise.all([
    prisma.researchLab.count(),
    prisma.associatedCentre.count(),
    prisma.faculty.count({ where: { isActive: true } }),
    prisma.staff.count({ where: { isActive: true } }),
    prisma.facultyStudent.count({
      where: {
        faculty: { isActive: true },
        OR: [{ expiryDate: null }, { expiryDate: { gte: today } }],
      },
    }),
    prisma.notification.count({ where: { isActive: true } }),
  ]);
  return { labs, centres, people: faculty + staff + scholars, announcements };
}

export default async function AboutPage() {
  let aboutData = { content: DEFAULT_CONTENT, image: '/campus.jpg' as string | null };

  const [record, heroData, counts] = await Promise.all([
    prisma.aboutUs.findFirst({
      select: { content: true, image: true },
      orderBy: { id: 'asc' },
    }).catch((err) => {
      console.error('Failed to fetch About Us content:', err);
      return null;
    }),
    getPageHero('about'),
    getDepartmentCounts().catch(() => null),
  ]);

  if (record) aboutData = record;

  return <AboutPageClient counts={counts} aboutData={aboutData} heroData={heroData} />;
}

