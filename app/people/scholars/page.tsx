import Hero from '@/components/Hero';
import { ScholarsDirectorySection } from '@/components/PeopleDirectorySections';
import { getPageHero } from '@/lib/page-hero';
import { getPeople } from '@/lib/people';

export const revalidate = 300;

export default async function ResearchScholarsPage() {
  const [{ scholars }, heroData] = await Promise.all([
    getPeople(),
    getPageHero('people'),
  ]);

  return (
    <div className="pb-20 relative">
      <Hero
        title="RESEARCH SCHOLARS"
        badge="HOME > PEOPLE > RESEARCH SCHOLARS"
        subtitle={heroData.subtitle}
        bgImage={heroData.image}
      />

      <div className="space-y-20 pt-10">
        <ScholarsDirectorySection scholars={scholars} showEmptyState />
      </div>
    </div>
  );
}
