"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Alert, Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import { ArrowUpRight, Check, Clock3, MapPin, Play, Plus, StopCircle, Users, Wrench } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabase";
import type { Home, Profile, TimeEntry } from "@/lib/types";
import { formatDate, formatDuration, formatTime, hoursBetween, istDateString } from "@/lib/time";

function dayStart(date: string) { return new Date(`${date}T00:00:00+05:30`).toISOString(); }
function dayEnd(date: string) { return new Date(new Date(dayStart(date)).getTime() + 24 * 60 * 60 * 1000).toISOString(); }

export default function DashboardPage() {
  const { profile } = useAuth();
  return profile?.role === "admin" ? <AdminDashboard/> : <WorkerDashboard/>;
}

function WorkerDashboard() {
  const { profile } = useAuth();
  const [homes, setHomes] = useState<Home[]>([]);
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [running, setRunning] = useState<TimeEntry | null>(null);
  const [homeId, setHomeId] = useState("");
  const [notes, setNotes] = useState("");
  const [tick, setTick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const today = istDateString();

  async function load() {
    if (!supabase || !profile) return;
    const [homeResult, entryResult, activeResult] = await Promise.all([
      supabase.from("homes").select("id,name,address,client_name,active").eq("active", true).order("name"),
      supabase.from("time_entries").select("*").eq("worker_id", profile.id).gte("start_time", dayStart(today)).lt("start_time", dayEnd(today)).order("start_time", { ascending: false }),
      supabase.from("time_entries").select("*").eq("worker_id", profile.id).is("end_time", null).maybeSingle(),
    ]);
    if (homeResult.error || entryResult.error || activeResult.error) setError("Could not load your work log. Check your connection and try again.");
    else {
      setHomes((homeResult.data || []) as Home[]);
      setEntries((entryResult.data || []) as TimeEntry[]);
      setRunning(activeResult.data as TimeEntry | null);
      setHomeId((current) => current || homeResult.data?.[0]?.id || "");
    }
  }
  useEffect(() => { void load(); }, [profile?.id, today]);
  useEffect(() => { if (!running) return; const interval = window.setInterval(() => setTick((value) => value + 1), 1000); return () => window.clearInterval(interval); }, [running?.id]);
  const homesById = useMemo(() => new Map(homes.map((home) => [home.id, home])), [homes]);
  const totalHours = entries.reduce((sum, entry) => sum + hoursBetween(entry.start_time, entry.end_time), 0);

  async function startWork(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !profile || !homeId) return;
    setBusy(true); setError("");
    const { error: insertError } = await supabase.from("time_entries").insert({ worker_id: profile.id, home_id: homeId, start_time: new Date().toISOString(), notes: notes.trim() || null });
    setBusy(false);
    if (insertError) setError(insertError.code === "23505" ? "You already have a running timer. Stop it before starting another." : insertError.message);
    else { setNotes(""); await load(); }
  }

  async function stopWork() {
    if (!supabase || !running || !window.confirm("Stop this work timer now?")) return;
    setBusy(true); setError("");
    const { error: updateError } = await supabase.from("time_entries").update({ end_time: new Date().toISOString() }).eq("id", running.id);
    setBusy(false);
    if (updateError) setError(updateError.message); else await load();
  }

  return <div className="mx-auto max-w-[1050px] animate-rise">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-bold text-[#748079]">{new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" }).format(new Date())}</p><h1 className="mt-1 font-serif text-[32px] leading-tight sm:text-[38px]">Good work, {profile?.full_name?.split(" ")[0]}.</h1></div><Link href="/app/history" className="hidden items-center gap-1 text-sm font-bold text-[#27634f] sm:flex">Full history <ArrowUpRight size={16}/></Link></div>
    {error && <Alert severity="error" className="mb-5" onClose={() => setError("")}>{error}</Alert>}
    <Paper variant="outlined" sx={{ mb: 2.5, p: { xs: 1.5, sm: 2 }, borderRadius: 2 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Chip color={running ? "success" : "default"} label={running ? "Timer live" : "Ready to work"} />
          <Box><Typography variant="body2" color="text.secondary">Today&apos;s time</Typography><Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2 }}>{totalHours.toFixed(1)} hours · {entries.length} visits</Typography></Box>
        </Stack>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={() => document.getElementById("work-actions")?.scrollIntoView({ behavior: "smooth", block: "center" })}>{running ? "View timer" : "Start a visit"}</Button>
          <Button component={Link} href="/app/history" variant="outlined">History</Button>
        </Stack>
      </Stack>
    </Paper>
    <div id="work-actions" className="grid gap-4 lg:grid-cols-[1.35fr_.65fr]">
      <section className={`overflow-hidden rounded-lg border p-5 sm:p-7 ${running ? "border-[#27634f] bg-[#1f4d3e] text-white" : "border-[#dfe8df] bg-white"}`}>
        {running ? <><div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.13em] text-[#cfe6bc]"><span className="status-dot"/>Work in progress</div><h2 className="mt-3 font-serif text-[28px]">{homesById.get(running.home_id)?.name || "Customer home"}</h2><p className="mt-1 flex items-center gap-1.5 text-sm text-white/65"><MapPin size={14}/>{homesById.get(running.home_id)?.address || "Started"} · {formatTime(running.start_time)}</p><div className="my-7 font-mono text-5xl font-semibold tabular-nums tracking-tight sm:text-6xl">{formatDuration(running.start_time)}</div><button disabled={busy} onClick={stopWork} className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-md bg-[#d9ef8b] text-base font-extrabold text-[#1f4d3e] hover:bg-[#e5f5ad]"><StopCircle size={20}/>{busy ? "Stopping..." : "Stop work"}</button></> : <><div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.13em] text-[#637168]"><Clock3 size={15}/>Ready when you are</div><h2 className="mt-3 font-serif text-[28px]">Start a visit</h2><form className="mt-5 space-y-4" onSubmit={startWork}><div><label className="label" htmlFor="home">Customer home</label><select className="field" id="home" value={homeId} onChange={(event) => setHomeId(event.target.value)} required><option value="" disabled>Select a home</option>{homes.map((home) => <option key={home.id} value={home.id}>{home.name}{home.client_name ? ` · ${home.client_name}` : ""}</option>)}</select>{homes.length === 0 && <p className="mt-2 text-xs text-[#8b5545]">No active homes yet. Ask your admin to add one.</p>}</div><div><label className="label" htmlFor="notes">Notes <span className="normal-case tracking-normal text-[#9ca69e]">(optional)</span></label><textarea id="notes" className="field min-h-[76px] resize-y" placeholder="What are you working on?" value={notes} onChange={(event) => setNotes(event.target.value)}/></div><button disabled={busy || homes.length === 0} className="btn-primary w-full text-base"><Play size={18} fill="currentColor"/>{busy ? "Starting..." : "Start work"}</button></form></>}
      </section>
      <section className="panel flex min-h-[210px] flex-col justify-between p-5 sm:p-6"><div><p className="text-xs font-extrabold uppercase tracking-[.13em] text-[#7b867f]">Today so far</p><p className="mt-5 font-serif text-5xl tabular-nums">{totalHours.toFixed(1)}<span className="ml-2 text-2xl text-[#839087]">hrs</span></p><p className="mt-2 text-sm text-[#77827a]">{entries.length} {entries.length === 1 ? "visit" : "visits"} logged</p></div><div className="mt-5 flex items-center justify-between border-t border-[#edf0eb] pt-4"><span className="text-xs font-semibold text-[#7b867f]">{running ? "Timer is active" : "Keep your log up to date"}</span><span className="grid h-9 w-9 place-items-center rounded-full bg-[#edf4e9] text-[#27634f]"><Clock3 size={17}/></span></div></section>
    </div>
    <section className="mt-8"><div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-extrabold uppercase tracking-[.13em] text-[#7b867f]">Today</p><h2 className="mt-1 font-serif text-[23px]">Recent visits</h2></div><Link className="text-xs font-bold text-[#27634f] sm:hidden" href="/app/history">See history</Link></div>
      {entries.length === 0 ? <div className="panel flex min-h-[132px] items-center justify-center px-5 text-center text-sm text-[#818c84]">Your visits for today will appear here.</div> : <div className="panel divide-y divide-[#edf0eb]">{entries.slice(0, 5).map((entry) => <div key={entry.id} className="flex items-center gap-3 px-4 py-4 sm:px-5"><span className="grid h-10 w-10 flex-none place-items-center rounded-md bg-[#eef4e9] text-[#27634f]"><MapPin size={18}/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{homesById.get(entry.home_id)?.name || "Customer home"}</p><p className="mt-1 truncate text-xs text-[#78837b]">{entry.notes || "No notes"}</p></div><div className="text-right"><p className="text-sm font-bold tabular-nums">{formatDuration(entry.start_time, entry.end_time)}</p><p className="mt-1 text-[11px] text-[#89938c]">{formatTime(entry.start_time)}{entry.end_time ? ` - ${formatTime(entry.end_time)}` : " · active"}</p></div></div>)}</div>}
    </section>
  </div>;
}

function AdminDashboard() {
  const [running, setRunning] = useState<TimeEntry[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [homes, setHomes] = useState<Home[]>([]);
  const [workersCount, setWorkersCount] = useState(0);
  const [tick, setTick] = useState(0);
  const [error, setError] = useState("");
  async function load() {
    if (!supabase) return;
    const [activeResult, peopleResult, homeResult] = await Promise.all([
      supabase.from("time_entries").select("*").is("end_time", null).order("start_time"),
      supabase.from("profiles").select("id,full_name,role,trade,active").eq("active", true).order("full_name"),
      supabase.from("homes").select("id,name,address,client_name,active").eq("active", true),
    ]);
    if (activeResult.error || peopleResult.error || homeResult.error) { setError("Could not load the live board. Check your admin profile and RLS setup."); return; }
    const ids = (activeResult.data || []).map((entry) => entry.worker_id);
    const homeIds = (activeResult.data || []).map((entry) => entry.home_id);
    const [workerResult, activeHomes] = await Promise.all([
      ids.length ? supabase.from("profiles").select("id,full_name,trade").in("id", ids) : Promise.resolve({ data: [], error: null }),
      homeIds.length ? supabase.from("homes").select("id,name,address,client_name").in("id", homeIds) : Promise.resolve({ data: [], error: null }),
    ]);
    const workerMap = new Map((workerResult.data || []).map((person: any) => [person.id, person]));
    const homeMap = new Map((activeHomes.data || []).map((home: any) => [home.id, home]));
    setRunning((activeResult.data || []).map((entry: any) => ({ ...entry, worker: workerMap.get(entry.worker_id), home: homeMap.get(entry.home_id) })) as TimeEntry[]);
    setProfiles((peopleResult.data || []) as Profile[]); setHomes((homeResult.data || []) as Home[]);
    setWorkersCount((peopleResult.data || []).filter((person: any) => person.role === "worker").length);
  }
  useEffect(() => { void load(); const interval = window.setInterval(() => { void load(); setTick((v) => v + 1); }, 30_000); return () => window.clearInterval(interval); }, []);
  useEffect(() => { const timer = window.setInterval(() => setTick((v) => v + 1), 1000); return () => window.clearInterval(timer); }, []);

  return <div className="mx-auto max-w-[1150px] animate-rise">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-bold text-[#748079]">Live overview · {new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" }).format(new Date())}</p><h1 className="mt-1 font-serif text-[32px] leading-tight sm:text-[38px]">The team, right now.</h1></div><Link href="/app/reports" className="btn-secondary"><ArrowUpRight size={16}/>Open reports</Link></div>
    {error && <Alert severity="error" className="mb-4" onClose={() => setError("")}>{error}</Alert>}
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3"><StatCard label="On the clock" value={String(running.length).padStart(2, "0")} icon={<Clock3 size={18}/>} accent/><StatCard label="Active workers" value={String(workersCount).padStart(2, "0")} icon={<Users size={18}/>}/><StatCard label="Active homes" value={String(homes.length).padStart(2, "0")} icon={<MapPin size={18}/>} className="col-span-2 sm:col-span-1"/></div>
    <div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-extrabold uppercase tracking-[.13em] text-[#7b867f]">Live timers</p><h2 className="mt-1 font-serif text-[23px]">Currently working</h2></div><button className="text-xs font-bold text-[#27634f]" onClick={() => void load()}>Refresh</button></div>
    {running.length === 0 ? <div className="panel flex min-h-[170px] flex-col items-center justify-center text-center"><span className="grid h-12 w-12 place-items-center rounded-full bg-[#eef4e9] text-[#27634f]"><Check size={21}/></span><p className="mt-3 font-bold">No active timers</p><p className="mt-1 text-sm text-[#818c84]">Live work appears here as the team checks in.</p></div> : <div className="grid gap-3 md:grid-cols-2">{running.map((entry) => <article key={entry.id} className="panel p-4 sm:p-5"><div className="flex items-start justify-between gap-4"><div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-[#f0e5d7] text-[#805a3b]"><Wrench size={19}/></span><div className="min-w-0"><p className="truncate font-bold">{entry.worker?.full_name || "Worker"}</p><p className="mt-1 text-xs text-[#78837b]">{entry.worker?.trade || "Team member"}</p></div></div><div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.1em] text-[#4d8653]"><span className="status-dot"/>LIVE</div></div><div className="mt-4 flex items-center justify-between border-t border-[#edf0eb] pt-4"><div className="min-w-0"><p className="truncate text-sm font-bold">{entry.home?.name || "Customer home"}</p><p className="mt-1 truncate text-xs text-[#859087]">{entry.home?.client_name || entry.home?.address || ""} · since {formatTime(entry.start_time)}</p></div><p className="ml-3 flex-none font-mono text-lg font-bold tabular-nums">{formatDuration(entry.start_time)}</p></div></article>)}</div>}
    <div className="mt-8 flex flex-wrap gap-3"><Link href="/app/manage" className="btn-secondary"><Plus size={16}/>Manage team & homes</Link><Link href="/app/entries" className="btn-secondary"><ClipboardIcon/>Review entries</Link></div>
  </div>;
}

function StatCard({ label, value, icon, accent = false, className = "" }: { label: string; value: string; icon: React.ReactNode; accent?: boolean; className?: string }) {
  return <Paper variant="outlined" className={className} sx={{ display: "flex", minHeight: 116, flexDirection: "column", justifyContent: "space-between", p: { xs: 2, sm: 2.5 }, borderColor: accent ? "#d6e3d2" : "divider", bgcolor: accent ? "#eaf2e8" : "background.paper", borderRadius: 2 }}><Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}><Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800 }}>{label}</Typography><Box sx={{ display: "grid", placeItems: "center", width: 34, height: 34, borderRadius: 1.5, bgcolor: "rgba(255,255,255,.8)", color: "primary.main" }}>{icon}</Box></Stack><Typography variant="h4" sx={{ fontFamily: "Georgia, serif", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{value}</Typography></Paper>;
}
function ClipboardIcon() { return <Clock3 size={16}/>; }
