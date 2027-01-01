import Hero from '@/components/Hero';
import PeopleDirectory from '@/components/PeopleDirectory';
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

      <PeopleDirectory faculty={faculty} scholars={scholars} staffList={staffList} />
    </div>
  );
}
