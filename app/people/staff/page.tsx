import Hero from '@/components/Hero';
import PeopleDirectory from '@/components/PeopleDirectory';
import { getPageHero } from '@/lib/page-hero';
import { getOfficeStaff } from '@/lib/people';

export const revalidate = 300;

export default async function StaffMembersPage() {
  const [staffList, heroData] = await Promise.all([
    getOfficeStaff(),
    getPageHero('people'),
  ]);

  return (
    <div className="pb-20 relative">
      <Hero
        title="STAFF MEMBERS"
        badge="HOME > PEOPLE > STAFF MEMBERS"
        subtitle={heroData.subtitle}
        bgImage={heroData.image}
      />

      <PeopleDirectory staffList={staffList} section="staff" />
    </div>
  );
}
