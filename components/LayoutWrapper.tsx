'use client';

import { useEffect, type ReactNode } from 'react';
import PageEngraving from './PageEngraving';
import PhysicsMark from './PhysicsMark';
import { usePathname } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import type { ProgrammeNavItem } from '@/lib/nav-programmes';

export default function LayoutWrapper({
  children,
  initialProgrammes,
}: {
  children: ReactNode;
  initialProgrammes?: ProgrammeNavItem[];
}) {
  const pathname = usePathname();
  const isPortalRoute = pathname?.startsWith('/dashboard') || pathname?.startsWith('/admin') || pathname?.startsWith('/faculty') || pathname === '/login' || pathname?.startsWith('/display') || pathname?.startsWith('/tv');

  // Ensure window always starts at the top when navigating between routes
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname]);

  if (isPortalRoute) {
    return <div className="flex-grow flex flex-col">{children}</div>;
  }

  return (
    <>
      <div className="physics-intro" aria-hidden="true">
        <PhysicsMark />
        <strong>DEPARTMENT OF PHYSICS, CUSAT</strong>
      </div>
      <Navbar key={pathname} initialProgrammes={initialProgrammes} />
      <main id="content" className="flex-grow site-content">
        {children}
        {pathname !== '/' && <PageEngraving section={pathname.split('/')[1]} />}
      </main>
      <Footer initialProgrammes={initialProgrammes} />
    </>
  );
}

