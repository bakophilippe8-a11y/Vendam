"use client";

import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { AuthScreen } from "@/components/auth/AuthScreen";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white flex items-center justify-center"><Loader2 size={32} className="animate-spin text-[#E8541A]" /></div>}>
      <AuthScreen initialMode="login" />
    </Suspense>
  );
}
