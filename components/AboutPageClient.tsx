import Link from 'next/link';
import { ArrowUpRight, Landmark, Microscope, UsersRound, Radio } from 'lucide-react';
import styles from './DepartmentMap.module.css';
import Hero from '@/components/Hero';
import { renderMarkdownText } from '@/lib/markdown';

// Markdown Parser Helper Function
function renderMarkdown(md: string) {
  return renderMarkdownText(md, 'No About Us content available yet.', {
    paragraphClassName: 'text-base sm:text-lg text-slate-700 leading-relaxed lg:leading-[1.75] font-sans font-normal text-left text-pretty my-4 sm:my-5',
  });
}

const destinations = [
  { key: 'labs', href: '/research', label: 'Research labs', Icon: Microscope },
  { key: 'centres', href: '/centres', label: 'Associated centres', Icon: Landmark },
  { key: 'people', href: '/people', label: 'People', Icon: UsersRound },
  { key: 'announcements', href: '/announcements', label: 'Announcements', Icon: Radio },
] as const;

type Counts = Record<(typeof destinations)[number]['key'], number>;

export default function AboutPageClient({
  counts,
  aboutData,
  heroData,
}: {
  counts: Counts | null;
  aboutData: { content: string; image: string | null };
  heroData?: { title: string; subtitle: string; image: string };
}) {
  const bannerImage = heroData?.image || aboutData?.image || '/campus.jpg';

  return (
    <div className="pb-24 relative">
      {/* Hero Header matching main homepage design */}
      <Hero
        title={heroData?.title || 'ABOUT DEPARTMENT'}
        badge="HOME > ABOUT"
        subtitle={heroData?.subtitle || ''}
        bgImage={bannerImage}
      />

      {/* Main Content Area: Simplified, Clean, left-aligned, large text */}
      <section className="max-w-6xl mx-auto px-4 sm:px-12 lg:px-20 py-10 sm:py-16">
        <div className="max-w-[74ch] space-y-8 text-left">
          <div className="space-y-6">
            {renderMarkdown(aboutData?.content || '')}
          </div>
        </div>

        <nav aria-labelledby="explore-heading" className={styles.explore}>
          <h2 id="explore-heading">Explore Our Department</h2>
          {counts && <p className={styles.caption}>Current listings on the department website</p>}
          <div className={styles.paths}>
            {destinations.map(({ key, href, label, Icon }) => (
              <Link key={key} href={href}>
                <span className={styles.orbit}>
                  <svg viewBox="0 0 140 140" aria-hidden="true" fill="none" stroke="currentColor">
                    <circle cx="70" cy="70" r="63" strokeDasharray="1 5" />
                    <circle cx="70" cy="70" r="52" opacity=".45" />
                    <circle cx="70" cy="18" r="5" fill="currentColor" />
                    <circle cx="70" cy="122" r="3" fill="currentColor" />
                  </svg>
                  <Icon aria-hidden="true" strokeWidth={1.6} />
                  {counts && <strong>{counts[key]}</strong>}
                </span>
                <span>{label} <ArrowUpRight size={16} aria-hidden="true" /></span>
              </Link>
            ))}
          </div>
        </nav>
      </section>
    </div>
  );
}
