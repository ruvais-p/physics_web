'use client';

import Link from 'next/link';
import FieldEngraving from './FieldEngraving';
import { recognitions } from './Recognitions';
import PhysicsMark from './PhysicsMark';
import { usePathname } from 'next/navigation';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import type { ProgrammeNavItem } from '@/lib/nav-programmes';
import { useProgrammes, handleInPageNav } from '@/lib/use-programmes';

export default function Footer({ initialProgrammes }: { initialProgrammes?: ProgrammeNavItem[] }) {
  const programmes = useProgrammes(initialProgrammes);
  const pathname = usePathname();
  const columns = [
    { label: 'Department', items: [
      { href: '/about', name: 'About us' }, { href: '/people', name: 'People' },
      { href: '/alumni', name: 'Alumni' }, { href: '/events', name: 'Events' },
      { href: '/news', name: 'News & awards' }, { href: '/announcements', name: 'Announcements' },
    ] },
    { label: 'Programmes', items: [...programmes, { href: '/courses', name: 'All programmes' }] },
    { label: 'Research', items: [
      { href: '/research', name: 'Laboratories' }, { href: '/facilities', name: 'Facilities' },
      { href: '/centres', name: 'Associated centres' }, { href: '/projects', name: 'Projects & grants' },
      { href: '/journals', name: 'Publications' }, { href: '/library', name: 'Department library' },
    ] },
  ];
  return (
    <footer className="site-footer">
      <FieldEngraving />
      <div className="wrap">
        <div className="footer-top">
          <Link href="/"><PhysicsMark />Department of Physics</Link>
          <button onClick={() => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}>Back to top <ArrowUp size={17}/></button>
        </div>
        <div className="footer-grid">
          <address>
            Cochin University of Science and Technology<br/>South Kalamassery, Kochi 682022<br/>Kerala, India
            <a href="mailto:phys@cusat.ac.in">phys@cusat.ac.in</a>
            <a href="tel:+914842577404">+91 484 2577404 / 2577401</a>
            <Link href="/contact">Admissions & contact <ArrowUpRight size={15}/></Link>
          </address>
          {columns.map(column => <div key={column.label}>
            <h3>{column.label}</h3>
            {column.items.map(item => <Link key={item.name} href={item.href}
              onClick={e => handleInPageNav(e, item.href, pathname)}>{item.name}</Link>)}
          </div>)}
        </div>
        <div className="recognition" aria-label="Accreditation and support">
          {recognitions.map(({ label }) => <span key={label}>{label}</span>)}
        </div>
        <div className="footer-end">
          <span>© {new Date().getFullYear()} Department of Physics, CUSAT</span>
          <a href="https://cusat.ac.in">University website <ArrowUpRight size={14}/></a>
          <a href="https://iqac.cusat.ac.in">IQAC <ArrowUpRight size={14}/></a>
        </div>
      </div>
    </footer>
  );
}
