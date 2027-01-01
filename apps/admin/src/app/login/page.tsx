'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/lib/toast';
import { AuthLayout } from '@/components/AuthLayout';
import {
  Eye,
  EyeOff,
  Loader2,
} from '@/components/icons';

export default function LoginPage() {
  const router = useRouter();
  const {
    user,
    isExecutive,
    loading: authLoading,
    signInWithPassword,
    signInWithMicrosoft,
    enterDemoExecutiveMode,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user && isExecutive) {
      router.replace('/');
    }
  }, [authLoading, user, isExecutive, router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Enter your email and password.');
      return;
    }

    setSubmitting(true);
    const { error } = await signInWithPassword(trimmedEmail, password);
    setSubmitting(false);

    if (error) {
      const msg = error.message || 'Email or password is incorrect.';
      setErrorMessage(msg);
      toast.error('Sign-in Failed', msg);
    } else {
      toast.success('Welcome back', 'Signed into KsTU SRC Portal.');
      router.replace('/');
    }
  };

  const handleMicrosoftSignIn = async () => {
    setErrorMessage(null);
    setSubmitting(true);
    const { error } = await signInWithMicrosoft();
    setSubmitting(false);

    if (error) {
      const msg = error.message || 'Microsoft sign-in failed.';
      setErrorMessage(msg);
      toast.error('Sign-in Failed', msg);
    }
  };

  const handleDemoPreview = () => {
    enterDemoExecutiveMode('admin');
    router.replace('/');
  };

  const inputClass =
    'w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)] disabled:opacity-50';

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display text-slate-900">Sign in</h1>
          <p className="text-sm text-slate-500 mt-1.5">
            For SRC executives. Students use the mobile app.
          </p>
        </div>

        {errorMessage ? (
          <div role="alert" aria-live="polite" className="px-4 py-3 rounded-xl bg-rose-50 text-rose-700 text-sm">
            {errorMessage}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="email-input" className="block text-sm font-semibold text-slate-800">
              Email
            </label>
            <input
              id="email-input"
              name="email"
              type="email"
              autoComplete="username"
              required
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              aria-invalid={!!errorMessage}
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="password-input" className="block text-sm font-semibold text-slate-800">
                Password
              </label>
              <Link href="/reset-password" className="text-sm font-semibold text-[#1E45FB] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="password-input"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                aria-invalid={!!errorMessage}
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || authLoading}
            className="w-full h-10 px-4 rounded-lg bg-[#1E45FB] hover:bg-[#1538D4] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.97] disabled:active:scale-100 motion-reduce:active:scale-100 transition-[background-color,color,border-color,box-shadow,transform] duration-[160ms] ease-[var(--ease-out)] cursor-pointer disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-label="Signing in" /> : 'Sign in'}
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-slate-500">or</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleMicrosoftSignIn}
          disabled={submitting || authLoading}
          className="w-full h-11 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-black font-display text-sm flex items-center justify-center gap-3 shadow-xs active:scale-[0.97] disabled:active:scale-100 motion-reduce:active:scale-100 transition-[background-color,color,border-color,box-shadow,transform] duration-[160ms] ease-[var(--ease-out)] cursor-pointer disabled:opacity-50"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin text-slate-900" aria-label="Signing in with Microsoft" />
          ) : (
            <span aria-hidden="true" className="grid grid-cols-2 gap-[1.5px] w-[18px] h-[18px] shrink-0">
              <span className="bg-[#F25022]" />
              <span className="bg-[#7FBA00]" />
              <span className="bg-[#00A4EF]" />
              <span className="bg-[#FFB900]" />
            </span>
          )}
          <span>Sign in with Microsoft</span>
        </button>

        {process.env.NODE_ENV === 'development' &&
        process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH === 'true' ? (
          <button
            type="button"
            onClick={handleDemoPreview}
            className="w-full text-center text-sm text-slate-500 hover:text-slate-900 hover:underline cursor-pointer"
          >
            Preview without signing in (development only)
          </button>
        ) : null}
      </div>
    </AuthLayout>
  );
}
