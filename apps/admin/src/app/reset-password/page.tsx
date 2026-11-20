'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { AuthLayout } from '@/components/AuthLayout';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Eye,
  EyeOff,
} from 'lucide-react';

export default function ResetPasswordPage() {
  const [isRecoverySession, setIsRecoverySession] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  const [email, setEmail] = useState('');
  const [requestSent, setRequestSent] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setIsRecoverySession(true);
      }
      setCheckingSession(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (session && event === 'SIGNED_IN')) {
        setIsRecoverySession(true);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleSendResetEmail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your official executive email address.');
      return;
    }

    setLoading(true);
    const redirectUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/auth/callback?type=recovery`
        : 'https://admin.src-kstu.com/auth/callback';

    const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
      redirectTo: redirectUrl,
    });
    setLoading(false);

    if (error) {
      setErrorMessage(error.message);
    } else {
      setRequestSent(true);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (newPassword.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please retype and verify.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setLoading(false);

    if (error) {
      setErrorMessage(error.message);
    } else {
      setPasswordUpdated(true);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] dark:bg-slate-950">
        <Loader2 className="h-8 w-8 text-[#1E45FB] animate-spin" />
      </div>
    );
  }

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display tracking-tight text-slate-900 dark:text-white">
            {isRecoverySession ? 'Set New Executive Password' : 'Reset Executive Password'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            {isRecoverySession
              ? 'Update your executive credentials for the KsTU SRC Administration Console.'
              : 'Enter your verified executive email address to receive a recovery link.'}
          </p>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            aria-live="polite"
            className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-600/60 text-amber-900 dark:text-amber-200 p-3.5 rounded-xl flex items-start gap-3 text-xs leading-relaxed shadow-xs"
          >
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="flex-1">{errorMessage}</div>
          </div>
        ) : null}

        {isRecoverySession ? (
          passwordUpdated ? (
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 space-y-4 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-[#00E96E]">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-display text-slate-900 dark:text-white">
                Password Updated Successfully
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Your credentials have been securely updated. You can now access the executive
                console.
              </p>
              <Link
                href="/"
                className="inline-flex items-center justify-center w-full h-10 px-4 rounded-lg font-semibold text-xs bg-[#1E45FB] hover:bg-[#1538D4] text-white transition-colors"
              >
                Continue to Executive Console
              </Link>
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="new-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  New Password *
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    name="new-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    placeholder="At least 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={loading}
                    className="w-full h-10 pl-3 pr-10 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Confirm New Password *
                </label>
                <input
                  id="confirm-password"
                  name="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={loading}
                  className="w-full h-10 px-3 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 px-4 rounded-lg bg-[#1E45FB] hover:bg-[#1538D4] text-white font-semibold text-xs shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <span>Save New Password</span>
                )}
              </button>
            </form>
          )
        ) : requestSent ? (
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#EEF2FF]/60 dark:bg-blue-950/30 space-y-3 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-[#1E45FB]/30 flex items-center justify-center text-[#00E96E]">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-display text-slate-900 dark:text-white">
              Recovery Instructions Sent
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              If <strong className="text-slate-900 dark:text-white">{email}</strong> belongs to an
              active KsTU SRC executive account, an email with a secure recovery link has been
              dispatched.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E45FB] dark:text-blue-400 hover:underline pt-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Executive Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSendResetEmail} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="reset-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Executive Email Address *
              </label>
              <input
                id="reset-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                spellCheck={false}
                placeholder="president@src-kstu.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className="w-full h-10 px-3 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 px-4 rounded-lg bg-[#1E45FB] hover:bg-[#1538D4] text-white font-semibold text-xs shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying &amp; Sending...</span>
                </>
              ) : (
                <span>Send Recovery Link</span>
              )}
            </button>

            <div className="pt-2 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
