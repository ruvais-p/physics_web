import Hero from '@/components/Hero';
import {
  FacultyDirectorySections,
  ScholarsDirectorySection,
  StaffDirectorySection,
} from '@/components/PeopleDirectorySections';
import { getPageHero } from '@/lib/page-hero';
import { getOfficeStaff, getPeople } from '@/lib/people';

export const revalidate = 300;

export default async function PeoplePage() {
  const [{ faculty, scholars }, staffList, heroData] = await Promise.all([
    getPeople(),
    getOfficeStaff(),
    getPageHero('people'),
  ]);

  return (
    <div className="pb-20 relative">
      <Hero
        title={heroData.title}
        badge="HOME > PEOPLE"
        subtitle={heroData.subtitle}
        bgImage={heroData.image}
      />

      <div className="space-y-20 pt-10">
        <FacultyDirectorySections faculty={faculty} previewLimit={3} />
        <ScholarsDirectorySection scholars={scholars} previewLimit={3} />
        <StaffDirectorySection staffList={staffList} previewLimit={3} />
      </div>
    </div>
  );
}
