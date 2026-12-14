import type { Metadata, Viewport } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import { Suspense } from 'react';
import { Nav, NavBar } from './nav';
import { Pwa } from './pwa';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk' });

export const metadata: Metadata = {
  title: 'Judge',
  description: 'Film criticism and viewing journal',
  appleWebApp: { capable: true, title: 'Judge', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  themeColor: '#121318',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="fr" className={`${inter.variable} ${spaceGrotesk.variable} antialiased`}>
      <body className="min-h-dvh bg-bg font-sans text-text">
        <main className="mx-auto max-w-xl px-6 pt-12 pb-32">{children}</main>
        <Suspense fallback={<NavBar pathname={null} />}>
          <Nav />
        </Suspense>
        <Pwa />
      </body>
    </html>
  );
}
