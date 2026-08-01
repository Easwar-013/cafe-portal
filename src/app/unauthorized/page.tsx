'use client';

import Link from 'next/link';
import { ShieldAlert, ArrowLeft, Coffee } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-[#faf7f2] flex items-center justify-center p-4 text-[#3d271d]">
      <div className="bg-white border border-[#e8dfd1] rounded-3xl p-8 max-w-md w-full text-center space-y-6 shadow-xl">
        <div className="inline-flex p-4 bg-rose-100 text-rose-700 rounded-2xl border border-rose-200">
          <ShieldAlert className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-black">Access Restricted</h1>
          <p className="text-xs text-[#8c7462] leading-relaxed">
            Your assigned role does not have permission to view this administration page.
          </p>
        </div>

        <div className="pt-2">
          <Link
            href="/login"
            className="w-full py-3 bg-[#8c5628] hover:bg-[#72431d] text-white font-bold rounded-xl text-xs transition shadow-md flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Return to Login
          </Link>
        </div>
      </div>
    </div>
  );
}