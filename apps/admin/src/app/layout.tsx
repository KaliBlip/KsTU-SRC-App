import type { Metadata } from 'next';
import 'lenis/dist/lenis.css';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { SileoToaster } from '@/components/ui/SileoToaster';

export const metadata: Metadata = {
  title: 'KsTU SRC Executive Portal',
  description:
    "Official Administration Dashboard for the Students' Representative Council, Kumasi Technical University",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased" style={{ colorScheme: 'light' }}>
      <body
        style={{
          backgroundColor: 'var(--background)',
          color: 'var(--foreground)',
          fontFamily: 'var(--font-body)',
        }}
        className="min-h-full flex flex-col selection:bg-[#3670FF]/20 selection:text-[#3670FF]"
      >
        <SileoToaster />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
