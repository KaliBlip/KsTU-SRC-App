import type { Metadata } from 'next';
import './globals.css';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { SileoToaster } from '@/components/SileoToaster';

export const metadata: Metadata = {
  title: "KsTU SRC Connect — Official Students' Representative Council App",
  description:
    "Official mobile platform of the Kumasi Technical University (KsTU) Students' Representative Council. Access campus announcements, past questions and legal resources, Main & Adako Jachie campus map, scholarships, and student insurance claims.",
  metadataBase: new URL('https://src-kstu.com'),
  openGraph: {
    title: 'KsTU SRC Connect — Official Student Hub',
    description:
      'Campus announcements, study resources, interactive campus map, scholarships, and student insurance claims for Kumasi Technical University students.',
    url: 'https://src-kstu.com',
    siteName: 'KsTU SRC Connect',
    locale: 'en_GH',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#F8F9FA] text-slate-900 text-[15px] leading-relaxed antialiased selection:bg-[#1E45FB] selection:text-white">
        <SileoToaster />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#1E45FB] focus:text-white focus:text-sm focus:font-semibold focus:shadow-lg"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
