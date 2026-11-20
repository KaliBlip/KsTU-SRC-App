'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Loader2, ShieldCheck, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function handleAuth() {
      try {
        // Parse search params or hash
        const hash = typeof window !== 'undefined' ? window.location.hash : '';
        const searchParams = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
        const type = searchParams.get('type');

        // Check if session is already established
        const { data: { session }, error } = await supabase.auth.getSession();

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

        // Wait brief moment for auth state to catch up if token exchange is in flight
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
          if (newSession) {
            subscription.unsubscribe();
            if (event === 'PASSWORD_RECOVERY') {
              router.replace('/reset-password');
            } else {
              router.replace('/');
            }
          }
        });

        // Timeout fallback after 4 seconds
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

    handleAuth();

    return () => {
      mounted = false;
    };
  }, [router, status]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-stone-950 text-stone-100 p-4">
      <div className="max-w-md w-full bg-stone-900 border border-stone-800 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
        {status === 'verifying' && (
          <>
            <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
            <h2 className="text-base font-semibold text-stone-100">Verifying Security Credentials</h2>
            <p className="text-xs text-stone-400">
              Validating executive session token with KsTU SRC Access Service...
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-base font-semibold text-stone-100">Executive Identity Verified</h2>
            <p className="text-xs text-stone-400">Redirecting to executive workspace...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="mx-auto w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-semibold text-stone-100">Verification Link Invalid or Expired</h2>
            <p className="text-xs text-stone-400">{errorMessage}</p>
            <div className="pt-2">
              <Link
                href="/login"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-semibold bg-stone-800 hover:bg-stone-700 text-stone-200 transition-colors"
              >
                Return to Executive Login
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
