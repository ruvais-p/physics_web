import Link from 'next/link';
import type { ReactNode } from 'react';
import Image from 'next/image';
import Hero, { type Slide } from '@/components/Hero';
import FieldEngraving from '@/components/FieldEngraving';
import NotificationsTicker, { type NotificationItem } from '@/components/NotificationsTicker';
import HomeEvents, { type HomeEventItem } from '@/components/HomeEvents';
import JournalCard from '@/components/JournalCard';
import type { Publication } from '@/lib/data';
import { prisma } from '@/lib/public-prisma';
import { sanitizeWebUrl } from '@/lib/url-security';
import { ArrowRight, ArrowUpRight, GraduationCap, Microscope, BookOpen, UsersRound } from 'lucide-react';
import { parseInlineMarkdown } from '@/lib/markdown';

export const revalidate = 300;

async function getHomeHeroSlides(): Promise<Slide[]> {
  try {
    const slides = await prisma.hero.findMany({
      where: { is_visible: true },
      select: { id: true, title: true, description: true, image: true },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    });

    return slides.map((slide) => ({
      id: String(slide.id),
      title: [slide.title],
      subtitle: slide.description,
      image: slide.image,
    }));
  } catch (error) {
    console.error('Failed to fetch home page hero slides:', error);
    return [];
  }
}

async function getHomeNotifications(): Promise<NotificationItem[]> {
  try {
    const notifications = await prisma.notification.findMany({
      where: { isActive: true },
      select: { id: true, title: true, category: true, link: true, pdfUrl: true, date: true },
      orderBy: { date: 'desc' },
    });

    return notifications.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      link: item.pdfUrl || sanitizeWebUrl(item.link) || '#',
      date: item.date.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
    }));
  } catch (error) {
    console.error('Failed to fetch home page notifications:', error);
    return [];
  }
}

async function getHomeEvents(): Promise<HomeEventItem[]> {
  try {
    const events = await prisma.event.findMany({
      select: {
        id: true,
        title: true,
        description: true,
        image: true,
        startDate: true,
        endDate: true,
        venue: true,
        apply_link: true,
      },
      orderBy: { startDate: 'desc' },
      take: 3,
    });

    return events.map((event) => ({
      id: event.id,
      title: event.title,
      description: event.description,
      image: event.image,
      startDate: event.startDate.toISOString(),
      endDate: event.endDate?.toISOString() ?? null,
      date: event.startDate.toISOString(),
      venue: event.venue,
      apply_link: event.apply_link,
    }));
  } catch (error) {
    console.error('Failed to fetch home page events from the database:', error);
    return [];
  }
}

async function getHomePublications(): Promise<Publication[]> {
  try {
    const publications = await prisma.facultyPublication.findMany({
      orderBy: [
        { publicationDate: { sort: 'desc', nulls: 'last' } },
        { createdAt: 'desc' },
      ],
      take: 4,
    });

    return publications.map((publication) => ({
      id: publication.id,
      title: publication.title,
      authors: publication.authors
        ? publication.authors.split(',').map((author) => author.trim()).filter(Boolean)
        : [],
      journal: publication.journal || '',
      year: publication.publicationDate?.getFullYear() ?? publication.createdAt.getFullYear(),
      volume: '',
      doi: publication.doi || '',
      citations: 0,
      category: publication.category || '',
      abstract: publication.description || '',
    }));
  } catch (error) {
    console.error('Failed to fetch home page publications from the database:', error);
    return [];
  }
}

const DEFAULT_ABOUT_CONTENT = `Established in 1971, the Department of Physics, CUSAT has maintained the highest standards in postgraduate education and scientific research. Over the years, the Department has become the premier destination for students in Kerala and across India seeking advanced studies in Physics. Our postgraduates and researchers are consistently placed in top faculty, postdoctoral, and Ph.D. positions at world-renowned research centers across the globe.

Going forward, the Department envisions continuing its mission of providing quality advanced training in Physics through its Integrated M.Sc., M.Sc., and Ph.D. research programs, driving fundamental scientific breakthroughs in materials science, quantum technology, and photonics.`;

async function getHomeAboutData(): Promise<{ content: string; image: string | null }> {
  try {
    const record = await prisma.aboutUs.findFirst({
      select: { content: true, image: true },
      orderBy: { id: 'asc' },
    });

    if (record && record.content && record.content.trim().length > 0) {
      return {
        content: record.content,
        image: record.image || null,
      };
    }
  } catch (error) {
    console.error('Failed to fetch About Us data for home page:', error);
  }

  return {
    content: DEFAULT_ABOUT_CONTENT,
    image: '/building-black-and-white.webp',
  };
}

function parseMarkdownText(text: string): ReactNode {
  return parseInlineMarkdown(text, { showExternalIcon: false });
}

interface HomeLabItem {
  id: string;
  name: string;
  image: string | null;
}

async function getHomeLabs(): Promise<HomeLabItem[]> {
  try {
    return await prisma.researchLab.findMany({
      select: {
        id: true,
        name: true,
        image: true,
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      take: 3,
    });
  } catch (error) {
    console.error('Failed to fetch home page research labs:', error);
    return [];
  }
}

function SectionHeading({ kicker, title, href, label }: {
  kicker: string; title: string; href: string; label: string;
}) {
  return (
    <div className="section-heading">
      <div><div className="eyebrow">{kicker}</div><h2>{title}</h2></div>
      <Link href={href} className="more">{label} <ArrowUpRight size={18}/></Link>
    </div>
  );
}

export default async function HomePage() {
  const [heroSlides, notifications, homeEvents, homePublications, aboutData, homeLabs] = await Promise.all([
    getHomeHeroSlides(),
    getHomeNotifications(),
    getHomeEvents(),
    getHomePublications(),
    getHomeAboutData(),
    getHomeLabs(),
  ]);

  return (
    <div className="home">
      <div className="home-lead">
        <NotificationsTicker notifications={notifications} />
        <Hero slides={heroSlides} />
      </div>
      <section className="wrap home-block intro">
        <div className="intro-image">
          <div className="campus-photo">
            <Image src={aboutData.image || '/building-black-and-white.webp'} alt="CUSAT campus" fill sizes="(max-width:800px) 100vw, 45vw" />
          </div>
        </div>
        <div>
          <div className="eyebrow">About the department</div>
          <h2>Physics at CUSAT</h2>
          {aboutData.content.split(/\n\s*\n/).filter(Boolean).slice(0, 2).map((p, i) => <p key={i}>{parseMarkdownText(p)}</p>)}
          <Link className="more" href="/about">More about us <ArrowRight size={18}/></Link>
        </div>
      </section>

      <nav className="wrap shortcuts" id="explore" aria-label="Explore the department">
        {[
          { href: '/courses', name: 'Programmes', icon: GraduationCap },
          { href: '/research', name: 'Research labs', icon: Microscope },
          { href: '/journals', name: 'Publications', icon: BookOpen },
          { href: '/people', name: 'Our people', icon: UsersRound },
        ].map(({ href, name, icon: Icon }) => (
          <Link href={href} key={href}><Icon strokeWidth={1.55} /><span>{name}</span><ArrowUpRight /></Link>
        ))}
      </nav>

      {homeEvents.length > 0 && <section className="home-block mist">
        <div className="wrap">
          <SectionHeading kicker="Department calendar" title="Events & workshops" href="/events" label="All events" />
          <HomeEvents events={homeEvents} />
        </div>
      </section>}

      {homeLabs.length > 0 && <section className="wrap home-block">
        <SectionHeading kicker="Inside our labs" title="Research laboratories" href="/research" label="All laboratories" />
        <div className="home-labs">
          {homeLabs.map(lab => (
            <Link key={lab.id} href={'/research/' + lab.id}>
              <Image src={lab.image || '/prism.png'} fill alt="" sizes="(max-width:800px) 100vw, 32vw" />
              <ArrowUpRight /><h3>{lab.name}</h3>
            </Link>
          ))}
        </div>
        <Link href="/facilities" className="more mt-7">Explore shared facilities <ArrowRight size={18} /></Link>
      </section>}

      <section className="home-block grants">
        <FieldEngraving />
        <div className="wrap">
          <div className="eyebrow">Sponsored research</div>
          <h2>Projects & grants</h2>
          <div className="figures">
            {[
              ['₹15+ Cr', 'Extramural funding'], ['50+', 'Sponsored projects'],
              ['8+', 'Funding agencies'], ['100%', 'Peer-reviewed'],
            ].map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}
          </div>
          <div className="agencies">
            <p>Funding partners include DST-SERB, ISRO RESPOND, BRNS / DAE, CSIR, UGC-DAE CSR, KSCSTE, DRDO and DST-INSPIRE.</p>
            <Link href="/projects" className="action outline-action">View projects <ArrowUpRight/></Link>
          </div>
        </div>
      </section>

      {homePublications.length > 0 && <section className="wrap home-block">
        <SectionHeading kicker="From our faculty" title="Latest publications" href="/journals" label="All publications" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {homePublications.map(pub => <JournalCard key={pub.id} publication={pub} />)}
        </div>
      </section>}
    </div>
  );
}
