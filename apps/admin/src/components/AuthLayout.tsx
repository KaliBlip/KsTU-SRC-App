'use client';

import React from 'react';
import { SrcPortalLogo } from '@/components/SrcPortalLogo';

interface AuthLayoutProps {
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen w-full bg-[#F8F9FA] flex flex-col items-center justify-center px-4 py-12 text-slate-900">
      <SrcPortalLogo size="md" />
      <div className="mt-8 w-full max-w-sm rounded-2xl bg-white p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_1px_8px_rgba(15,23,42,0.04)]">
        {children}
      </div>
      <p className="mt-8 text-sm text-slate-500">
        Need help? <a href="mailto:support@src-kstu.com" className="font-semibold text-slate-700 hover:underline">support@src-kstu.com</a>
      </p>
    </div>
  );
};

export default AuthLayout;
