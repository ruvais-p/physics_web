import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Hero from '@/components/Hero';
import { renderMarkdownText } from '@/lib/markdown';

// Markdown Parser Helper Function
function renderMarkdown(md: string) {
  return renderMarkdownText(md, 'No About Us content available yet.', {
    paragraphClassName: 'text-base sm:text-lg lg:text-[20px] text-slate-700 leading-relaxed lg:leading-[1.75] font-sans font-normal text-left sm:text-justify my-4 sm:my-5',
  });
}

const DEPARTMENT_CARDS = [
  {
    href: '/research',
    title: 'Research & Labs',
    cta: 'Explore Laboratories',
  },
  {
    href: '/centres',
    title: 'Associated Centres',
    cta: 'Explore Centres',
  },
  {
    href: '/people',
    title: 'People',
    cta: 'Meet Our People',
  },
  {
    href: '/events',
    title: 'Announcements',
    cta: 'View News and Upcoming Events',
  },
] as const;

export default function AboutPageClient({
  aboutData,
  heroData,
}: {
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
        <div className="max-w-4xl space-y-8 text-left">
          <div className="space-y-6">
            {renderMarkdown(aboutData?.content || '')}
          </div>
        </div>

        {/* Quick Navigation / Discover More Section */}
        <div className="pt-16 border-t border-slate-200 mt-16 space-y-8 font-sans">
          <div className="space-y-2 text-left">
            <h3 className="font-serif text-2xl sm:text-3xl font-extrabold text-oxford">
              Explore Our Department
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 pt-2">
            {DEPARTMENT_CARDS.map((card) => (
              <Link
                key={card.href}
                href={card.href}
                className="group relative flex flex-col justify-between p-5 xl:p-6 rounded-3xl bg-slate-50 hover:bg-white border border-slate-200/90 hover:border-cyan-500/50 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden"
              >
                <h4 className="font-serif text-lg xl:text-xl font-bold leading-snug text-oxford group-hover:text-cyan-dark transition-colors">
                  {card.title}
                </h4>
                <div className="pt-6 min-h-[4rem] flex items-center justify-between gap-3 text-xs sm:text-sm font-bold leading-snug text-oxford group-hover:text-cyan-dark transition-colors">
                  <span>{card.cta}</span>
                  <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
