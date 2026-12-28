import Hero from '@/components/Hero';
import { getPageHero } from '@/lib/page-hero';

export const metadata = {
  title: 'Library | Department of Physics, CUSAT',
  description: 'Explore library resources, reference collections, and digital access portals at the Department of Physics, CUSAT.',
};

export const revalidate = 300;

export default async function LibraryPage() {
  const heroData = await getPageHero('library');

  return (
    <div className="pb-24 relative bg-surface-canvas text-oxford min-h-screen">
      
      {/* Hero Header matching main homepage design */}
      <Hero
        title={heroData.title}
        badge="HOME > LIBRARY"
        subtitle={heroData.subtitle}
        bgImage={heroData.image}
      />

      {/* Main Content Area */}
      <section className="max-w-6xl mx-auto px-6 sm:px-12 lg:px-20 py-16">
        <div className="max-w-4xl space-y-8 text-left">
          {/* Color Accent line */}
          <div className="w-16 h-1 bg-cyan-accent rounded-full" />
          
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-oxford">
            Library resources
          </h2>
          
          <div className="space-y-6 text-base sm:text-lg lg:text-lg text-slate-600 leading-relaxed font-sans font-normal">
            <p>
              The Department of Physics Library serves as a vital repository of knowledge, supporting the academic and research endeavors of our Integrated M.Sc., M.Sc., and Ph.D. students. The library houses an extensive collection of specialized literature across theoretical and experimental physics.
            </p>
            
            <h3 className="text-2xl font-bold text-oxford pt-4">Collections & facilities</h3>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 text-base font-semibold text-slate-800">
              <li className="flex items-center space-x-3 bg-white border border-slate-200 rounded-xl p-5">
                <span className="text-cyan-accent">✦</span>
                <span>Over 5,000 reference textbooks</span>
              </li>
              <li className="flex items-center space-x-3 bg-white border border-slate-200 rounded-xl p-5">
                <span className="text-cyan-accent">✦</span>
                <span>Subscriptions to leading physics journals</span>
              </li>
              <li className="flex items-center space-x-3 bg-white border border-slate-200 rounded-xl p-5">
                <span className="text-cyan-accent">✦</span>
                <span>Archived M.Sc. dissertations & Ph.D. theses</span>
              </li>
              <li className="flex items-center space-x-3 bg-white border border-slate-200 rounded-xl p-5">
                <span className="text-cyan-accent">✦</span>
                <span>High-speed digital terminal workstation</span>
              </li>
            </ul>

            <h3 className="text-2xl font-bold text-oxford pt-4">Digital Library Subscriptions</h3>
            <p>
              Through the CUSAT campus-wide network, library users have remote and on-site access to premium online resources including:
            </p>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-base text-slate-600">
              <li className="flex items-center space-x-3 bg-white border border-slate-200 rounded-xl p-5">
                <span className="text-cyan-accent">•</span>
                <span>American Physical Society (APS) Journals</span>
              </li>
              <li className="flex items-center space-x-3 bg-white border border-slate-200 rounded-xl p-5">
                <span className="text-cyan-accent">•</span>
                <span>Institute of Physics (IOP) Publishing</span>
              </li>
              <li className="flex items-center space-x-3 bg-white border border-slate-200 rounded-xl p-5">
                <span className="text-cyan-accent">•</span>
                <span>Elsevier ScienceDirect & SpringerLink</span>
              </li>
              <li className="flex items-center space-x-3 bg-white border border-slate-200 rounded-xl p-5">
                <span className="text-cyan-accent">•</span>
                <span>IEEE Xplore Digital Library</span>
              </li>
            </ul>

            <div className="bg-white p-8 rounded-2xl border border-slate-200 mt-6 space-y-3">
              <h4 className="text-lg font-bold text-oxford">Operating Details</h4>
              <div className="text-sm text-slate-600 space-y-1">
                <p><strong>Timing:</strong> Monday to Friday, 9:00 AM – 4:30 PM (IST)</p>
                <p><strong>Closed on:</strong> Saturdays, Sundays, and public holidays</p>
                <p><strong>Access:</strong> Physics department identity cards are required for borrowing privileges.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
