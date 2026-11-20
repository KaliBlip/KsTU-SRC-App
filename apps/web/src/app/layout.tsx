import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: "KsTU SRC Connect — Official Students' Representative Council App & Digital Hub",
  description:
    "Official mobile platform of the Kumasi Technical University (KsTU) Students' Representative Council. Access verified campus announcements, Main & Adako Jachie GPS wayfinding, SRC scholarships, and student welfare insurance claims.",
  metadataBase: new URL('https://src-kstu.com'),
  openGraph: {
    title: 'KsTU SRC Connect — Official Student Digital Hub',
    description:
      'Verified SRC announcements, Main Campus & Adako Jachie wayfinding, scholarships, and student insurance claims for 15,000+ KsTU students.',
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
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-[#F8F9FA] dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased selection:bg-[#1E45FB] selection:text-white">
        <ThemeProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#1E45FB] focus:text-white focus:text-xs focus:font-body-bold focus:shadow-lg"
          >
            Skip to main content
          </a>
          <SiteHeader />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </ThemeProvider>
      </body>
    </html>
  );
}
