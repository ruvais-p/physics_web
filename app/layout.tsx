import { connection } from 'next/server';
import { previewWithoutDatabase } from '@/lib/public-prisma';
import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter/index.css';
import '@fontsource-variable/manrope/index.css';
import '@/app/globals.css';
import '@/app/site.css';
import LayoutWrapper from '@/components/LayoutWrapper';
import { getProgrammesNavItems } from '@/lib/nav-programmes-server';
import { DEFAULT_PROGRAMME_ITEMS } from '@/lib/nav-programmes';


export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: 'Department of Physics | CUSAT',
    template: '%s | Department of Physics - CUSAT',
  },
  description:
    'Official Portal of the Department of Physics, Cochin University of Science and Technology (CUSAT). Excellence in fundamental physics, photonics, materials science, and cosmology.',
  keywords: [
    'Department of Physics',
    'CUSAT Physics',
    'MSc Physics CUSAT',
    'PhD Physics Kochi',
    'Nanomaterials',
    'Photonics',
    'Theoretical Cosmology',
    'Cochin University',
  ],
  authors: [{ name: 'Department of Physics, CUSAT' }],
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // A Docker build has no DB connection. Render on request instead of caching empty pages.
  if (previewWithoutDatabase && process.env.NODE_ENV === 'production') await connection();

  let programmes = DEFAULT_PROGRAMME_ITEMS;
  try {
    programmes = await getProgrammesNavItems();
  } catch (error) {
    console.error('Error fetching programmes in RootLayout:', error);
  }

  return (
    <html lang="en" className="font-sans" suppressHydrationWarning>
      <body
        className="min-h-screen flex flex-col bg-surface-canvas text-on-surface font-sans antialiased"
        suppressHydrationWarning
      >
        <LayoutWrapper initialProgrammes={programmes}>{children}</LayoutWrapper>
      </body>
    </html>
  );
}
