"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, ClipboardList, Clock3, FileBarChart2, House, LogOut, Settings2, Users } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabase";

const workerLinks = [
  { href: "/app", label: "Today", icon: Clock3 },
  { href: "/app/history", label: "History", icon: ClipboardList },
];
const adminLinks = [
  { href: "/app", label: "Live board", icon: Activity },
  { href: "/app/reports", label: "Reports", icon: FileBarChart2 },
  { href: "/app/entries", label: "Entries", icon: ClipboardList },
  { href: "/app/manage", label: "Manage", icon: Settings2 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile } = useAuth();
  const links = profile?.role === "admin" ? adminLinks : workerLinks;
  async function signOut() { await supabase?.auth.signOut(); router.replace("/"); }

  return <div className="min-h-screen bg-[#f6f7f2] lg:grid lg:grid-cols-[238px_1fr]">
    <aside className="hidden border-r border-[#e1e7df] bg-white lg:fixed lg:inset-y-0 lg:flex lg:w-[238px] lg:flex-col">
      <Link href="/app" className="flex h-[78px] items-center gap-3 border-b border-[#edf0eb] px-6"><span className="grid h-9 w-9 place-items-center rounded-md bg-[#27634f] text-[#d9ef8b]"><House size={19}/></span><span className="text-[12px] font-extrabold tracking-[.08em]">GHAR KA DOCTOR</span></Link>
      <div className="px-4 pt-7"><p className="mb-3 px-3 text-[10px] font-extrabold uppercase tracking-[.16em] text-[#9ba49e]">Workspace</p><nav className="space-y-1">{links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={`flex h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold ${pathname === href ? "bg-[#eaf2e8] text-[#27634f]" : "text-[#68746d] hover:bg-[#f5f7f4]"}`}><Icon size={18}/>{label}</Link>)}</nav></div>
      <div className="mt-auto border-t border-[#edf0eb] p-4"><div className="mb-3 flex items-center gap-3 px-2"><span className="grid h-9 w-9 place-items-center rounded-full bg-[#f0e5d7] text-sm font-extrabold text-[#805a3b]">{profile?.full_name?.slice(0,1).toUpperCase() || "?"}</span><div className="min-w-0"><p className="truncate text-sm font-bold">{profile?.full_name}</p><p className="truncate text-xs text-[#78837b]">{profile?.role === "admin" ? "Administrator" : profile?.trade || "Worker"}</p></div></div><button onClick={signOut} className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-semibold text-[#68746d] hover:bg-[#f5f7f4]"><LogOut size={17}/>Sign out</button></div>
    </aside>
    <header className="sticky top-0 z-20 flex h-[62px] items-center justify-between border-b border-[#e1e7df] bg-[#f6f7f2]/95 px-4 backdrop-blur-md lg:col-start-2 lg:h-[70px] lg:px-9">
      <Link href="/app" className="flex items-center gap-2.5 lg:hidden"><span className="grid h-8 w-8 place-items-center rounded-md bg-[#27634f] text-[#d9ef8b]"><House size={17}/></span><span className="text-[11px] font-extrabold tracking-[.08em]">GHAR KA DOCTOR</span></Link>
      <div className="hidden text-sm font-bold text-[#66726a] lg:block">{links.find((item) => item.href === pathname)?.label || "Work log"}</div>
      <div className="ml-auto flex items-center gap-2"><span className="status-dot"/><span className="text-xs font-semibold text-[#67736b]">IST · Asia/Kolkata</span><button aria-label="Sign out" title="Sign out" onClick={signOut} className="ml-2 grid h-9 w-9 place-items-center rounded-md text-[#68746d] hover:bg-white lg:hidden"><LogOut size={17}/></button></div>
    </header>
    <main className="min-h-[calc(100vh-62px)] px-4 pb-24 pt-6 sm:px-6 lg:col-start-2 lg:px-9 lg:pb-10 lg:pt-8">{children}</main>
    <nav className="fixed inset-x-0 bottom-0 z-30 grid border-t border-[#e1e7df] bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur-md lg:hidden" style={{ gridTemplateColumns: `repeat(${links.length}, minmax(0, 1fr))` }}>{links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={`flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-md text-[10px] font-bold ${pathname === href ? "text-[#27634f]" : "text-[#849088]"}`}><Icon size={19}/>{label}</Link>)}</nav>
  </div>;
}
