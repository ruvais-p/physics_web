'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X, ChevronRight, ChevronDown } from 'lucide-react';
import {
  DEFAULT_PROGRAMME_ITEMS,
  type ProgrammeNavItem,
} from '@/lib/nav-programmes';
import { useProgrammes, handleInPageNav } from '@/lib/use-programmes';

interface NavItem {
  name: string;
  href: string;
  iconType: 'chevron' | 'dropdown';
  dropdown?: ProgrammeNavItem[];
}

const NAV_ITEMS: NavItem[] = [
  {
    name: 'Home',
    href: '/',
    iconType: 'chevron',
  },
  {
    name: 'About',
    href: '/about',
    iconType: 'chevron',
  },
  {
    name: 'People',
    href: '/people',
    iconType: 'chevron',
    dropdown: [
      { name: 'Faculty Members', href: '/people/faculty' },
      { name: 'Staff Members', href: '/people/staff' },
      { name: 'Research Scholars', href: '/people/scholars' },
    ],
  },
  {
    name: 'Programmes',
    href: '/courses',
    iconType: 'chevron',
    dropdown: DEFAULT_PROGRAMME_ITEMS,
  },
  {
    name: 'Research',
    href: '/research',
    iconType: 'chevron',
    dropdown: [
      { name: 'Research Laboratories', href: '/research' },
      { name: 'Projects & Grants', href: '/projects' },
      { name: 'Publications', href: '/journals' },
      { name: 'Key Facilities', href: '/facilities' },
      { name: 'Associated Centres', href: '/centres' },
    ],
  },
  {
    name: 'Announcements',
    href: '/announcements',
    iconType: 'chevron',
    dropdown: [
      { name: 'Events', href: '/events' },
      { name: 'News', href: '/news' },
      { name: 'Notifications', href: '/announcements' },
    ],
  },
  {
    name: 'Alumni',
    href: '/alumni',
    iconType: 'chevron',
  },
  {
    name: 'Contact',
    href: '/contact',
    iconType: 'chevron',
  },
];

const DARK_HERO_ROUTES = [
  '/',
  '/about',
  '/people',
  '/people/faculty',
  '/people/staff',
  '/people/scholars',
  '/courses',
  '/research',
  '/facilities',
  '/journals',
  '/projects',
  '/events',
  '/news',
  '/announcements',
  '/contact',
  '/alumni',
  '/library',
  '/centres',
];

interface NavbarProps {
  initialProgrammes?: ProgrammeNavItem[];
}

export default function Navbar({ initialProgrammes }: NavbarProps = {}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [expandedMobileItem, setExpandedMobileItem] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();

  const programmes = useProgrammes(initialProgrammes);

  // Close mobile drawer when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setExpandedMobileItem(null);
  }, [pathname]);

  const navItems = NAV_ITEMS.map((item) => {
    if (item.name === 'Programmes') {
      return {
        ...item,
        dropdown: programmes,
      };
    }
    return item;
  });

  // Check if current route has a dark full-bleed hero banner
  const hasDarkHero =
    DARK_HERO_ROUTES.includes(pathname) ||
    pathname.startsWith('/events/') ||
    pathname.startsWith('/research/') ||
    pathname.startsWith('/facilities/') ||
    pathname.startsWith('/centres/');

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 40) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isWhiteNav = !hasDarkHero || isScrolled || mobileMenuOpen;

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    closeMobile = false
  ) => {
    handleInPageNav(e, href, pathname, () => {
      if (closeMobile) setMobileMenuOpen(false);
      setActiveDropdown(null);
    });
  };

  return (
    <header className="sticky top-0 z-50 w-full transition-all duration-300">
      {/* Dynamic Top-Attached Navbar Container (Sleek & Compact) */}
      <div
        className={`w-full px-4 sm:px-8 lg:px-12 py-2.5 sm:py-3.5 lg:py-4 transition-all duration-300 border-b ${isWhiteNav
            ? 'bg-white/95 backdrop-blur-xl border-slate-200/80 shadow-md shadow-oxford/5'
            : 'bg-transparent border-transparent'
          }`}
      >
        <div className="max-w-[1536px] mx-auto flex items-center justify-between">

          {/* Left: Brand Logo (Department of Physics) */}
          <div className="flex items-center shrink-0">
            <Link
              id="nav-brand-link"
              href="/"
              scroll={true}
              onClick={(e) => handleNavClick(e, '/')}
              className="flex items-center group py-1"
              aria-label="Department of Physics Home"
            >
              <div className="h-10 sm:h-12 lg:h-14 w-auto text-cyan-accent group-hover:scale-105 transition-transform duration-300 drop-shadow-sm flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 255 184" className="h-full w-auto fill-current text-cyan-accent overflow-visible">
                  <text x="2" y="124" fontFamily="Georgia, 'Times New Roman', serif" fontSize="110" fontWeight="900" fill="currentColor">D</text>
                  <g transform="translate(112, 80)">
                    <ellipse cx="0" cy="0" rx="25" ry="70" stroke="currentColor" strokeWidth="3.5" fill="none" />
                    <ellipse cx="0" cy="0" rx="25" ry="70" stroke="currentColor" strokeWidth="3.5" fill="none" transform="rotate(60)" />
                    <ellipse cx="0" cy="0" rx="25" ry="70" stroke="currentColor" strokeWidth="3.5" fill="none" transform="rotate(-60)" />
                    <circle cx="0" cy="0" r="16" fill="currentColor" />
                  </g>
                  <text x="145" y="124" fontFamily="Georgia, 'Times New Roman', serif" fontSize="110" fontWeight="900" fill="currentColor">P</text>
                </svg>
              </div>
            </Link>
          </div>

          {/* Right: Desktop Navigation Links, CUSAT Logo & Mobile Menu Toggle */}
          <div className="flex items-center gap-5 sm:gap-6 xl:gap-7">
            {/* Desktop Navigation Links */}
            <nav id="desktop-navbar" className="hidden lg:flex items-center space-x-6 xl:space-x-8">
              {navItems.map((item) => {
                const isDirectActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href.split('#')[0]));
                const isDropdownActive = Boolean(item.dropdown?.some((sub) => pathname === sub.href || (sub.href !== '/' && pathname.startsWith(sub.href.split('#')[0]))));
                const isActive = isDirectActive || isDropdownActive;
                const hasDropdown = Boolean(item.dropdown && item.dropdown.length > 0);

                return (
                  <div
                    key={item.name}
                    className="relative group"
                    onMouseEnter={() => hasDropdown && setActiveDropdown(item.name)}
                    onMouseLeave={() => setActiveDropdown(null)}
                  >
                    <Link
                      id={`nav-link-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                      href={item.href}
                      scroll={true}
                      onClick={(e) => handleNavClick(e, item.href)}
                      className={`flex items-center space-x-1.5 text-base sm:text-lg lg:text-lg font-semibold transition-colors ${isWhiteNav
                          ? isActive ? 'text-cyan-accent font-bold' : 'text-oxford hover:text-cyan-accent'
                          : isActive ? 'text-white font-bold drop-shadow' : 'text-white/90 hover:text-cyan-accent'
                        }`}
                    >
                      <span>{item.name}</span>
                      {hasDropdown && (
                        <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${activeDropdown === item.name ? 'rotate-180 text-cyan-accent' : 'opacity-70'}`} />
                      )}
                    </Link>

                    {/* Dropdown Menu */}
                    {hasDropdown && activeDropdown === item.name && (
                      <div className="absolute top-full left-1/2 -translate-x-1/2 pt-4 z-50">
                        <div className={`w-72 sm:w-80 max-h-[75vh] overflow-y-auto border rounded-xl shadow-2xl p-2.5 transition-colors ${isWhiteNav
                            ? 'bg-white/95 border-slate-200 shadow-xl'
                            : 'bg-slate-900/95 backdrop-blur-2xl border-white/20'
                          }`}>
                          {item.dropdown?.map((sub) => (
                            <Link
                              key={`${sub.name}-${sub.href}`}
                              href={sub.href}
                              scroll={true}
                              onClick={(e) => handleNavClick(e, sub.href)}
                              className={`block px-4 py-2.5 rounded-lg text-sm sm:text-base transition-colors leading-snug ${isWhiteNav
                                  ? 'text-slate-800 hover:bg-slate-100 hover:text-cyan-accent font-medium'
                                  : 'text-slate-200 hover:bg-white/15 hover:text-sky-300'
                                }`}
                            >
                              {sub.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* Divider between Nav Links and CUSAT Logo */}
            <div className={`hidden lg:block h-7 sm:h-8 w-px transition-colors ${isWhiteNav ? 'bg-slate-200' : 'bg-white/30'}`} />

            {/* CUSAT University Red Logo on Right Side */}
            <a
              href="https://cusat.ac.in"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center group shrink-0"
              aria-label="Cochin University of Science and Technology"
            >
              <Image
                src="/CUSAT3.png"
                alt="CUSAT Logo"
                width={56}
                height={56}
                className="h-9 sm:h-11 lg:h-12 w-auto object-contain group-hover:scale-105 transition-transform duration-300 drop-shadow-sm"
              />
            </a>

            {/* Mobile Menu Toggle Button */}
            <div className="flex lg:hidden items-center">
              <button
                id="mobile-menu-toggle-btn"
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className={`p-3 rounded-xl focus:outline-none transition-colors ${isWhiteNav ? 'text-oxford hover:bg-slate-100' : 'text-white hover:bg-white/20'
                  }`}
                aria-expanded={mobileMenuOpen}
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-8 h-8" /> : <Menu className="w-8 h-8" />}
              </button>
            </div>
          </div>

        </div>

        {/* Mobile Menu Drawer (Scrollable, with Accordion Submenus) */}
        {mobileMenuOpen && (
          <div
            className={`lg:hidden mt-3 pt-3 border-t max-h-[calc(100vh-5.5rem)] overflow-y-auto overscroll-contain pb-8 space-y-1.5 ${
              isWhiteNav ? 'border-slate-200' : 'border-white/20'
            }`}
          >
            {navItems.map((item) => {
              const isDirectActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href.split('#')[0]));
              const isDropdownActive = Boolean(item.dropdown?.some((sub) => pathname === sub.href || (sub.href !== '/' && pathname.startsWith(sub.href.split('#')[0]))));
              const isActive = isDirectActive || isDropdownActive;
              const hasDropdown = Boolean(item.dropdown && item.dropdown.length > 0);
              const isExpanded = expandedMobileItem === item.name;

              return (
                <div key={item.name} className="space-y-1">
                  <div className="flex items-center justify-between rounded-xl">
                    <Link
                      href={item.href}
                      scroll={true}
                      onClick={(e) => handleNavClick(e, item.href, !hasDropdown)}
                      className={`flex-1 flex items-center px-4 py-2.5 rounded-xl text-base font-semibold transition-colors ${
                        isActive
                          ? 'text-cyan-accent font-bold bg-cyan-accent/10'
                          : isWhiteNav
                          ? 'text-oxford hover:bg-slate-100 hover:text-cyan-accent'
                          : 'text-white hover:bg-white/15'
                      }`}
                    >
                      <span>{item.name}</span>
                    </Link>

                    {hasDropdown && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMobileItem(isExpanded ? null : item.name)
                        }
                        className={`p-2.5 rounded-xl transition-colors cursor-pointer ${
                          isWhiteNav
                            ? 'text-slate-600 hover:bg-slate-100 hover:text-oxford'
                            : 'text-white/80 hover:bg-white/15 hover:text-white'
                        }`}
                        aria-expanded={isExpanded}
                        aria-label={`Toggle ${item.name} submenu`}
                      >
                        <ChevronDown
                          className={`w-5 h-5 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180 text-cyan-accent' : ''
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {hasDropdown && isExpanded && (
                    <div
                      className={`pl-4 pr-1 py-1 space-y-1 border-l-2 ml-5 ${
                        isWhiteNav ? 'border-cyan-accent/30 bg-slate-50/60 rounded-r-xl' : 'border-white/30 bg-white/5 rounded-r-xl'
                      }`}
                    >
                      {item.dropdown?.map((sub) => {
                        const isSubActive = pathname === sub.href || (sub.href !== '/' && pathname.startsWith(sub.href.split('#')[0]));
                        return (
                          <Link
                            key={`mobile-${sub.name}-${sub.href}`}
                            href={sub.href}
                            scroll={true}
                            onClick={(e) => handleNavClick(e, sub.href, true)}
                            className={`block px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                              isSubActive
                                ? 'text-cyan-accent font-bold bg-cyan-accent/10'
                                : isWhiteNav
                                ? 'text-slate-700 hover:text-cyan-accent hover:bg-white'
                                : 'text-slate-200 hover:text-white hover:bg-white/10'
                            }`}
                          >
                            {sub.name}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

      </div>
    </header>
  );
}
