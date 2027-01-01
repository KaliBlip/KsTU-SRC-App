'use client';

import { AuthLayout } from '@/components/AuthLayout';
import { supabase } from '@/lib/supabase';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
} from '@/components/icons';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';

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
          <h1 className="text-2xl font-display text-slate-900">
            {isRecoverySession ? 'Choose a new password' : 'Reset your password'}
          </h1>
          <p className="text-sm text-slate-500 mt-1.5">
            {isRecoverySession
              ? 'Use at least 8 characters.'
              : 'We’ll email you a link to reset it.'}
          </p>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            aria-live="polite"
            className="px-4 py-3 rounded-xl bg-rose-50 text-rose-700 text-sm"
          >
            {errorMessage}
          </div>
        ) : null}

        {isRecoverySession ? (
          passwordUpdated ? (
            <div className="space-y-4 text-center">
              <h3 className="text-lg font-display text-slate-900 dark:text-white">
                Password updated
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                You can now use your new password.
              </p>
              <Link
                href="/"
                className="inline-flex items-center justify-center w-full h-10 px-4 rounded-lg font-semibold text-sm bg-[#1E45FB] hover:bg-[#1538D4] text-white transition-colors"
              >
                Continue
              </Link>
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="new-password"
                  className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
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
                    className="w-full h-10 pl-3 pr-10 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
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
                  className="w-full h-10 px-3 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 px-4 rounded-lg bg-[#1E45FB] hover:bg-[#1538D4] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.97] disabled:active:scale-100 motion-reduce:active:scale-100 transition-[background-color,color,border-color,box-shadow,transform] duration-[160ms] ease-[var(--ease-out)] cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving…</span>
                  </>
                ) : (
                  <span>Save password</span>
                )}
              </button>
            </form>
          )
        ) : requestSent ? (
          <div className="space-y-3 text-center">
            <h3 className="text-lg font-display text-slate-900 dark:text-white">
              Check your email
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              If {email} has an executive account, a reset link is on its way.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E45FB] dark:text-blue-400 hover:underline pt-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSendResetEmail} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="reset-email"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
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
                placeholder=""
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className="w-full h-10 px-3 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 px-4 rounded-lg bg-[#1E45FB] hover:bg-[#1538D4] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.97] disabled:active:scale-100 motion-reduce:active:scale-100 transition-[background-color,color,border-color,box-shadow,transform] duration-[160ms] ease-[var(--ease-out)] cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending…</span>
                </>
              ) : (
                <span>Send reset link</span>
              )}
            </button>

            <div className="pt-2 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
