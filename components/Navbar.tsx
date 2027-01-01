'use client';

import Image from 'next/image';
import Link from 'next/link';
import PhysicsMark from './PhysicsMark';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, Menu, Search, X } from 'lucide-react';
import type { ProgrammeNavItem } from '@/lib/nav-programmes';
import { handleInPageNav, useProgrammes } from '@/lib/use-programmes';

type Section = ProgrammeNavItem & { children?: ProgrammeNavItem[] };

export default function Navbar({ initialProgrammes }: { initialProgrammes?: ProgrammeNavItem[] }) {
  const pathname = usePathname();
  const programmes = useProgrammes(initialProgrammes);
  const [open, setOpen] = useState('');
  const [mobile, setMobile] = useState(false);
  const [query, setQuery] = useState('');
  const search = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  const sections: Section[] = [
    { name: 'Home', href: '/' },
    { name: 'About', href: '/about', children: [
      { name: 'Alumni', href: '/alumni' },
      { name: 'Department library', href: '/library' },
      { name: 'CUSAT website', href: 'https://cusat.ac.in' },
    ] },
    { name: 'Academics', href: '/courses', children: programmes },
    { name: 'Research', href: '/research', children: [
      { name: 'Projects & grants', href: '/projects' },
      { name: 'Publications', href: '/journals' },
      { name: 'Facilities', href: '/facilities' },
      { name: 'Associated centres', href: '/centres' },
    ] },
    { name: 'People', href: '/people', children: [
      { name: 'Faculty members', href: '/people/faculty' },
      { name: 'Research scholars', href: '/people/scholars' },
      { name: 'Staff members', href: '/people/staff' },
    ] },
    { name: 'Updates', href: '/announcements', children: [
      { name: 'Events', href: '/events' },
      { name: 'News & awards', href: '/news' },
    ] },
    { name: 'Contact', href: '/contact' },
  ];
  const destinations = sections.flatMap(s => [s, ...(s.children || [])])
    .filter(item => (item.name + ' ' + item.href + (item.href === '/courses' ? ' programmes curriculum' : ''))
    .toLowerCase().includes(query.trim().toLowerCase()));

  const close = useCallback(() => {
    setOpen('');
    setMobile(false);
    search.current?.close();
  }, []);
  const showSearch = useCallback(() => {
    close();
    setQuery('');
    search.current?.showModal();
  }, [close]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        if (mobile) menu.current?.focus();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        showSearch();
      }
    };
    const outside = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', outside);
    };
  }, [mobile, close, showSearch]);

  const link = (item: ProgrammeNavItem) => (
    <Link key={item.href + item.name} href={item.href}
      onClick={e => handleInPageNav(e, item.href, pathname, close)}>
      {item.name}<ArrowUpRight size={16} />
    </Link>
  );

  return (
    <header ref={header} className="site-header">
      <a className="skip-link" href="#content">Skip to content</a>
      <div className="wrap masthead">
        <Link className="brand" href="/" onClick={e => handleInPageNav(e, '/', pathname, close)}>
          <Image src="/CUSAT3.png" alt="" width={48} height={58} loading="eager" />
          <div><strong>CUSAT</strong><span>Department of Physics</span></div>
        </Link>
        <nav id="primary-nav" className={mobile ? 'main-nav expanded' : 'main-nav'} aria-label="Main navigation">
          {sections.map(({ name, href, children }) => {
            const active = pathname === href || (href !== '/' && pathname.startsWith(href + '/')) ||
              children?.some(item => item.href === pathname || pathname.startsWith(item.href + '/'));
            const expanded = open === name;
            return (
              <div className="nav-group" key={name} data-active={active || undefined}
                onPointerEnter={e => { if (e.pointerType === 'mouse' && !mobile) setOpen(name); }}
                onPointerLeave={e => { if (e.pointerType === 'mouse' && !mobile) setOpen(''); }}
                onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget) && !mobile) setOpen(''); }}>
                <Link href={href} aria-current={pathname === href ? 'page' : undefined}
                  onClick={e => handleInPageNav(e, href, pathname, close)}>{name}</Link>
                {children && <>
                  <button aria-label={name + ' menu'} aria-expanded={expanded}
                    onClick={e => setOpen(expanded && (mobile || !e.detail) ? '' : name)}><ChevronDown size={15} /></button>
                  {expanded && <div className="nav-pop">{children.map(link)}</div>}
                </>}
              </div>
            );
          })}
        </nav>
        <div className="nav-tools">
          <button className="icon-btn" aria-label="Search site" title="Search (Ctrl + K)" onClick={showSearch}><Search size={21} /></button>
          <button ref={menu} className="icon-btn menu-toggle" aria-expanded={mobile} aria-controls="primary-nav"
            aria-label="Toggle navigation" onClick={() => { setOpen(''); setMobile(!mobile); }}>{mobile ? <X /> : <Menu />}</button>
          <Link className="header-mark" href="/" aria-label="Department of Physics home" onClick={e => handleInPageNav(e, '/', pathname, close)}>
            <PhysicsMark />
          </Link>
        </div>
      </div>
      <dialog className="site-search" ref={search} aria-label="Search site" onClick={e => { if (e.target === e.currentTarget) close(); }}>
        <div>
          <div className="search-input">
            <Search size={23} />
            <input autoFocus aria-label="Search pages and programmes" placeholder="Search pages and programmes…"
              value={query} onChange={e => setQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') search.current?.querySelector('a')?.click(); }} />
            <button className="icon-btn" aria-label="Close search" onClick={close}><X size={20}/></button>
          </div>
          <div className="search-results">
            {destinations.map(link)}
            {!destinations.length && <p>No matches. Try “faculty” or “courses”.</p>}
          </div>
        </div>
      </dialog>
    </header>
  );
}
