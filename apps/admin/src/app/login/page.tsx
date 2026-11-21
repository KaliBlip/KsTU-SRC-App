'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { AuthLayout } from '@/components/AuthLayout';
import {
  Eye,
  EyeOff,
  Loader2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Lock,
  Mail,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const {
    user,
    isExecutive,
    loading: authLoading,
    signInWithPassword,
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
      setErrorMessage('Please provide both your official executive email and password.');
      return;
    }

    setSubmitting(true);
    const { error } = await signInWithPassword(trimmedEmail, password);
    setSubmitting(false);

    if (error) {
      setErrorMessage(
        error.message || 'Invalid credentials or network failure. Please verify and try again.',
      );
    } else {
      router.replace('/');
    }
  };

  const handleDemoPreview = () => {
    enterDemoExecutiveMode('admin');
    router.replace('/');
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        {/* Clean Welcome Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-display tracking-tight text-slate-900 dark:text-white">
            Welcome to KsTU SRC Portal
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            Enter your verified executive email and password to access the administration console.
          </p>
        </div>

        {/* Auth Error Banner */}
        {errorMessage ? (
          <div
            role="alert"
            aria-live="polite"
            className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-600/60 text-amber-900 dark:text-amber-200 p-3.5 rounded-xl flex items-start gap-3 text-xs leading-relaxed shadow-xs"
          >
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-semibold block text-amber-900 dark:text-amber-100 mb-0.5">
                Authentication Denied
              </span>
              <span>{errorMessage}</span>
            </div>
          </div>
        ) : null}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="email-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Executive Email Address
            </label>
            <div className="relative flex rounded-lg shadow-xs border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden focus-within:border-[#1E45FB] focus-within:ring-2 focus-within:ring-[#1E45FB]/20 transition-all">
              <div className="pl-3 flex items-center pointer-events-none text-slate-400">
                <Mail className="h-4 w-4" />
              </div>
              <input
                id="email-input"
                name="email"
                type="email"
                autoComplete="username"
                required
                spellCheck={false}
                placeholder="president@src-kstu.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                aria-invalid={!!errorMessage}
                className="w-full h-10 pl-2.5 pr-3 text-xs bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="password-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Executive Password
              </label>
              <Link
                href="/reset-password"
                className="text-xs font-semibold text-[#1E45FB] dark:text-blue-400 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative flex rounded-lg shadow-xs border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden focus-within:border-[#1E45FB] focus-within:ring-2 focus-within:ring-[#1E45FB]/20 transition-all">
              <div className="pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="h-4 w-4" />
              </div>
              <input
                id="password-input"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                aria-invalid={!!errorMessage}
                className="w-full h-10 pl-2.5 pr-10 text-xs bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="pt-2 space-y-2.5">
            <button
              type="submit"
              disabled={submitting || authLoading}
              className="w-full h-10 px-4 rounded-lg bg-[#1E45FB] hover:bg-[#1538D4] text-white font-semibold text-xs shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Authenticating Session...</span>
                </>
              ) : (
                <>
                  <span>Authorize Executive Access</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            {process.env.NODE_ENV === 'development' ? (
              <button
                type="button"
                onClick={handleDemoPreview}
                className="w-full h-10 px-4 rounded-lg bg-[#EEF2FF] dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-[#1E45FB] dark:text-blue-300 border border-[#1E45FB]/25 font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-[#1E45FB] dark:text-blue-400" />
                <span>Quick Preview Console (Executive Dev Mode)</span>
              </button>
            ) : null}
          </div>
        </form>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          <span className="font-mono font-bold text-slate-700 dark:text-slate-300 block mb-0.5">
            INVITE-ONLY ACCESS POLICY
          </span>
          Executive credentials are provisioned exclusively by the KsTU SRC IT Directorate via
          Supabase Auth. Regular students authenticate on the mobile app via Microsoft Entra ID.
        </div>
      </div>
    </AuthLayout>
  );
}
