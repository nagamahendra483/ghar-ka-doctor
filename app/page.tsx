"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, BriefcaseBusiness, Eye, EyeOff, House, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabase";

export default function SignInPage() {
  const router = useRouter();
  const { session, profile, loading, error: authError } = useAuth();
  const [signup, setSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { if (!loading && session && profile) router.replace("/app"); }, [loading, session, profile, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setError("Supabase is not configured. Add the values from .env.example to .env.local."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      if (signup) {
        const { data, error: signUpError } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName.trim() } } });
        if (signUpError) throw signUpError;
        if (!data.session) setMessage("Account created. Check your email to confirm, then sign in. New accounts are workers until an admin updates their profile.");
        else setMessage("Account created. Your admin can now activate and assign your trade.");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      }
    } catch (issue) { setError(issue instanceof Error ? issue.message : "Something went wrong. Please try again."); }
    finally { setBusy(false); }
  }

  return <main className="page-grain min-h-screen lg:grid lg:grid-cols-[minmax(0,1.08fr)_minmax(430px,.92fr)]">
    <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#1d483b] p-12 text-white lg:flex xl:p-16">
      <div className="absolute -right-36 -top-32 h-[540px] w-[540px] rounded-full border border-white/10" />
      <div className="absolute -right-12 -top-8 h-[290px] w-[290px] rounded-full border border-white/10" />
      <div className="relative flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-lg bg-[#d9ef8b] text-[#1d483b]"><House size={23} strokeWidth={2.5}/></span><span className="text-[15px] font-bold tracking-wide">GHAR KA DOCTOR</span></div>
      <div className="relative max-w-[550px] pb-10">
        <p className="mb-5 text-xs font-bold uppercase tracking-[.2em] text-[#d9ef8b]">Work, accounted for.</p>
        <h1 className="font-serif text-6xl leading-[1.05] xl:text-7xl">Good work deserves a good record.</h1>
        <p className="mt-7 max-w-md text-base leading-7 text-white/70">One clear view of every visit, every hour, and every home your team takes care of.</p>
      </div>
      <div className="relative flex items-center gap-2 text-sm text-white/55"><ShieldCheck size={16}/> Private time logs for your team</div>
    </section>
    <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
      <div className="w-full max-w-[410px] animate-rise">
        <div className="mb-10 flex items-center gap-3 lg:hidden"><span className="grid h-10 w-10 place-items-center rounded-lg bg-[#27634f] text-[#d9ef8b]"><House size={21}/></span><span className="text-sm font-extrabold tracking-wide">GHAR KA DOCTOR</span></div>
        <p className="mb-2 text-sm font-bold uppercase tracking-[.13em] text-[#627168]">Team timekeeping</p>
        <h2 className="font-serif text-[38px] leading-tight">{signup ? "Create your account" : "Welcome back"}</h2>
        <p className="mt-3 text-[15px] leading-6 text-[#68746d]">{signup ? "Your account will be created as a worker." : "Sign in to see your work log."}</p>
        <form className="mt-8 space-y-5" onSubmit={submit}>
          {signup && <div><label className="label" htmlFor="fullName">Full name</label><input id="fullName" autoComplete="name" className="field" value={fullName} onChange={(event) => setFullName(event.target.value)} required /></div>}
          <div><label className="label" htmlFor="email">Email address</label><input id="email" className="field" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
          <div><label className="label" htmlFor="password">Password</label><div className="relative"><input id="password" className="field pr-12" type={showPassword ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} required /><button className="absolute right-0 top-0 grid h-12 w-12 place-items-center text-[#748079]" type="button" title={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></div>
          {(error || authError) && <p role="alert" className="rounded-md border border-[#f1cfc7] bg-[#fff7f4] px-3 py-2.5 text-sm text-[#9f4635]">{error || authError}</p>}
          {message && <p role="status" className="rounded-md border border-[#d6e5cb] bg-[#f5faef] px-3 py-2.5 text-sm text-[#42643c]">{message}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? "Please wait..." : signup ? "Create account" : "Sign in"}<ArrowRight size={17}/></button>
        </form>
        <div className="mt-6 text-center text-sm text-[#68746d]">{signup ? "Already have an account?" : "New to the team?"}<button className="ml-1 font-bold text-[#27634f] underline decoration-[#bfd2c4] underline-offset-4" onClick={() => { setSignup(!signup); setError(""); setMessage(""); }} type="button">{signup ? "Sign in" : "Create worker account"}</button></div>
        <div className="mt-10 flex items-center justify-center gap-2 text-xs text-[#8a948e]"><BriefcaseBusiness size={14}/> Work entries are shown in India Standard Time</div>
      </div>
    </section>
  </main>;
}
