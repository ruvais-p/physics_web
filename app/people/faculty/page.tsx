import Hero from '@/components/Hero';
import { FacultyDirectorySections } from '@/components/PeopleDirectorySections';
import { getPageHero } from '@/lib/page-hero';
import { getPeople } from '@/lib/people';

export const revalidate = 300;

export default async function FacultyMembersPage() {
  const [{ faculty }, heroData] = await Promise.all([
    getPeople(),
    getPageHero('people'),
  ]);

  return (
    <div className="pb-20 relative">
      <Hero
        title="FACULTY MEMBERS"
        badge="HOME > PEOPLE > FACULTY MEMBERS"
        subtitle={heroData.subtitle}
        bgImage={heroData.image}
      />

      <div className="space-y-20 pt-10">
        <FacultyDirectorySections faculty={faculty} showEmptyState />
      </div>
    </div>
  );
}
