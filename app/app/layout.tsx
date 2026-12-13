"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { session, profile, loading, error } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && !session) router.replace("/"); }, [loading, session, router]);
  if (loading || (session && !profile && !error)) return <div className="grid min-h-screen place-items-center bg-[#f6f7f2]"><div className="flex items-center gap-3 text-sm font-semibold text-[#68746d]"><span className="h-4 w-4 animate-spin rounded-full border-2 border-[#cdd8ce] border-t-[#27634f]"/>Loading your workspace</div></div>;
  if (!session) return <div className="grid min-h-screen place-items-center text-sm text-[#68746d]">Taking you to sign in...</div>;
  if (error || !profile) return <div className="grid min-h-screen place-items-center p-5"><div className="panel max-w-md p-6"><p className="font-serif text-2xl">Account needs attention</p><p className="mt-3 text-sm leading-6 text-[#68746d]">{error || "Your profile could not be loaded."}</p></div></div>;
  return <AppShell>{children}</AppShell>;
}
