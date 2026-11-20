'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { Loader2, ShieldCheck, AlertCircle } from 'lucide-react';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function handleAuth() {
      try {
        const hash = typeof window !== 'undefined' ? window.location.hash : '';
        const searchParams = new URLSearchParams(
          typeof window !== 'undefined' ? window.location.search : '',
        );
        const type = searchParams.get('type');

        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          if (!mounted) return;
          setStatus('error');
          setErrorMessage(error.message);
          return;
        }

        if (hash.includes('error=')) {
          const params = new URLSearchParams(hash.replace('#', '?'));
          const desc = params.get('error_description') || 'Authentication verification failed.';
          if (!mounted) return;
          setStatus('error');
          setErrorMessage(desc);
          return;
        }

        if (type === 'recovery' || hash.includes('type=recovery')) {
          if (!mounted) return;
          setStatus('success');
          router.replace('/reset-password');
          return;
        }

        if (session) {
          if (!mounted) return;
          setStatus('success');
          router.replace('/');
          return;
        }

        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((event, newSession) => {
          if (newSession) {
            subscription.unsubscribe();
            if (event === 'PASSWORD_RECOVERY') {
              router.replace('/reset-password');
            } else {
              router.replace('/');
            }
          }
        });

        setTimeout(() => {
          if (mounted && status === 'verifying') {
            router.replace('/login');
          }
        }, 4000);
      } catch (err: unknown) {
        if (!mounted) return;
        setStatus('error');
        setErrorMessage(err instanceof Error ? err.message : 'Failed to complete verification.');
      }
    }

    void handleAuth();

    return () => {
      mounted = false;
    };
  }, [router, status]);

  return (
    <div
      style={{ backgroundColor: 'var(--background)', color: 'var(--foreground)' }}
      className="min-h-screen flex flex-col items-center justify-center p-4"
    >
      <SurfaceCard className="max-w-md w-full text-center space-y-4">
        {status === 'verifying' ? (
          <>
            <div
              style={{
                backgroundColor: 'var(--primary-soft)',
                color: 'var(--primary)',
                borderRadius: 20,
              }}
              className="mx-auto w-14 h-14 flex items-center justify-center"
            >
              <Loader2 className="w-7 h-7 animate-spin" strokeWidth={1.8} />
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>
              Verifying Security Credentials
            </h2>
            <p style={{ color: 'var(--secondary)', fontSize: 13 }}>
              Validating executive session token with KsTU SRC Access Service...
            </p>
          </>
        ) : null}

        {status === 'success' ? (
          <>
            <div
              style={{
                backgroundColor: 'var(--success-surface)',
                color: 'var(--success)',
                borderRadius: 20,
              }}
              className="mx-auto w-14 h-14 flex items-center justify-center"
            >
              <ShieldCheck className="w-7 h-7" strokeWidth={1.8} />
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>
              Executive Identity Verified
            </h2>
            <p style={{ color: 'var(--secondary)', fontSize: 13 }}>
              Redirecting to executive workspace...
            </p>
          </>
        ) : null}

        {status === 'error' ? (
          <>
            <div
              style={{
                backgroundColor: 'var(--error-surface)',
                color: 'var(--error)',
                borderRadius: 20,
              }}
              className="mx-auto w-14 h-14 flex items-center justify-center"
            >
              <AlertCircle className="w-7 h-7" strokeWidth={1.8} />
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>
              Verification Link Invalid or Expired
            </h2>
            <p style={{ color: 'var(--secondary)', fontSize: 13 }}>{errorMessage}</p>
            <div className="pt-2">
              <Link
                href="/login"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  fontFamily: 'var(--font-body-bold)',
                  borderRadius: 9999,
                  fontSize: 13,
                }}
                className="inline-flex items-center justify-center px-5 py-2.5"
              >
                Return to Executive Login
              </Link>
            </div>
          </>
        ) : null}
      </SurfaceCard>
    </div>
  );
}
