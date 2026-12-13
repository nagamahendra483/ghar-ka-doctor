"use client";

import { FormEvent, useEffect, useState } from "react";
import { Building2, Check, MailPlus, MapPin, Plus, UserRound, UserRoundX } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabase";
import type { Home, Profile } from "@/lib/types";

export default function ManagePage() {
  const { session } = useAuth();
  const [workers, setWorkers] = useState<Profile[]>([]);
  const [homes, setHomes] = useState<Home[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [trade, setTrade] = useState("");
  const [homeName, setHomeName] = useState("");
  const [address, setAddress] = useState("");
  const [clientName, setClientName] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const [workerResult, homeResult] = await Promise.all([
      supabase.from("profiles").select("id,full_name,role,trade,active").order("full_name"),
      supabase.from("homes").select("id,name,address,client_name,active").order("name"),
    ]);
    if (workerResult.error || homeResult.error) setError("Could not load management data. Confirm your admin access.");
    else { setWorkers((workerResult.data || []) as Profile[]); setHomes((homeResult.data || []) as Home[]); }
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);

  async function addWorker(event: FormEvent) {
    event.preventDefault();
    if (!session) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/workers", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ full_name: name, email, trade }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not invite worker.");
      setName(""); setEmail(""); setTrade(""); setNotice("Worker invited. They can set their password from the email invitation."); await load();
    } catch (issue) { setError(issue instanceof Error ? issue.message : "Worker could not be invited."); }
    finally { setBusy(false); }
  }

  async function updateWorker(worker: Profile, changes: Partial<Profile>) {
    if (!supabase) return;
    setError(""); setNotice("");
    const { error: updateError } = await supabase.from("profiles").update(changes).eq("id", worker.id);
    if (updateError) setError(updateError.message); else { setNotice("Worker updated."); await load(); }
  }

  async function addHome(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setError(""); setNotice("");
    const { error: insertError } = await supabase.from("homes").insert({ name: homeName.trim(), address: address.trim() || null, client_name: clientName.trim() || null });
    setBusy(false);
    if (insertError) setError(insertError.message); else { setHomeName(""); setAddress(""); setClientName(""); setNotice("Home added."); await load(); }
  }

  async function toggleHome(home: Home) {
    if (!supabase) return;
    const { error: updateError } = await supabase.from("homes").update({ active: !home.active }).eq("id", home.id);
    if (updateError) setError(updateError.message); else await load();
  }

  return <div className="mx-auto max-w-[1150px] animate-rise">
    <div className="mb-7"><p className="text-sm font-bold text-[#748079]">People and places</p><h1 className="mt-1 font-serif text-[32px] leading-tight sm:text-[38px]">Manage</h1></div>
    {error && <p role="alert" className="mb-4 rounded-md border border-[#f1cfc7] bg-[#fff7f4] p-3 text-sm text-[#9f4635]">{error}</p>}
    {notice && <p role="status" className="mb-4 rounded-md border border-[#d6e5cb] bg-[#f5faef] p-3 text-sm text-[#42643c]">{notice}</p>}
    <section className="mb-8"><div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-extrabold uppercase tracking-[.13em] text-[#7b867f]">Team access</p><h2 className="mt-1 font-serif text-[23px]">Workers</h2></div><span className="flex items-center gap-1.5 text-xs font-semibold text-[#78837b]"><UserRound size={15}/>{workers.filter((worker) => worker.role === "worker" && worker.active).length} active</span></div>
      <form onSubmit={addWorker} className="panel mb-4 p-4 sm:p-5"><div className="mb-4 flex items-center gap-2 text-sm font-bold"><MailPlus size={17} className="text-[#27634f]"/>Invite a worker</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.2fr_1fr_auto]"><div><label className="label" htmlFor="worker-name">Full name</label><input id="worker-name" className="field" value={name} onChange={(event) => setName(event.target.value)} required/></div><div><label className="label" htmlFor="worker-email">Email</label><input id="worker-email" className="field" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required/></div><div><label className="label" htmlFor="worker-trade">Trade</label><input id="worker-trade" className="field" placeholder="Plumber, electrician..." value={trade} onChange={(event) => setTrade(event.target.value)} required/></div><button disabled={busy} className="btn-primary self-end"><MailPlus size={16}/>{busy ? "Sending..." : "Send invite"}</button></div><p className="mt-3 text-xs text-[#818c84]">The worker receives a secure password setup link by email.</p></form>
      {loading ? <div className="panel p-5 text-sm text-[#7e8981]">Loading team...</div> : <div className="panel divide-y divide-[#edf0eb]">{workers.filter((worker) => worker.role === "worker").map((worker) => <div key={worker.id} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5"><span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-[#f0e5d7] text-[#805a3b]"><UserRound size={18}/></span><div className="min-w-[140px] flex-1"><p className="text-sm font-bold">{worker.full_name}</p><p className="mt-1 text-xs text-[#839087]">{worker.active ? "Active" : "Inactive"}</p></div><label className="sr-only" htmlFor={`trade-${worker.id}`}>Trade for {worker.full_name}</label><input id={`trade-${worker.id}`} className="field h-10 min-h-10 max-w-[210px] text-sm" aria-label={`Trade for ${worker.full_name}`} defaultValue={worker.trade || ""} placeholder="Set trade" onBlur={(event) => { if (event.target.value.trim() !== (worker.trade || "")) void updateWorker(worker, { trade: event.target.value.trim() || null }); }}/><button title={worker.active ? "Deactivate worker" : "Reactivate worker"} aria-label={worker.active ? "Deactivate worker" : "Reactivate worker"} onClick={() => void updateWorker(worker, { active: !worker.active })} className={`grid h-10 w-10 flex-none place-items-center rounded-md ${worker.active ? "text-[#a34c3a] hover:bg-[#fff1ed]" : "text-[#43824d] hover:bg-[#eef5eb]"}`}>{worker.active ? <UserRoundX size={18}/> : <Check size={18}/>}</button></div>)}</div>}
    </section>
    <section><div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-extrabold uppercase tracking-[.13em] text-[#7b867f]">Customer locations</p><h2 className="mt-1 font-serif text-[23px]">Homes</h2></div><span className="flex items-center gap-1.5 text-xs font-semibold text-[#78837b]"><Building2 size={15}/>{homes.filter((home) => home.active).length} active</span></div>
      <form onSubmit={addHome} className="panel mb-4 p-4 sm:p-5"><div className="mb-4 flex items-center gap-2 text-sm font-bold"><Plus size={17} className="text-[#27634f]"/>Add a home</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.2fr_1fr_auto]"><div><label className="label" htmlFor="home-name">Home name</label><input id="home-name" className="field" placeholder="Mehta residence" value={homeName} onChange={(event) => setHomeName(event.target.value)} required/></div><div><label className="label" htmlFor="home-address">Address</label><input id="home-address" className="field" placeholder="Area, city" value={address} onChange={(event) => setAddress(event.target.value)}/></div><div><label className="label" htmlFor="client-name">Client name</label><input id="client-name" className="field" value={clientName} onChange={(event) => setClientName(event.target.value)}/></div><button disabled={busy} className="btn-primary self-end"><Plus size={17}/>{busy ? "Adding..." : "Add home"}</button></div></form>
      {loading ? <div className="panel p-5 text-sm text-[#7e8981]">Loading homes...</div> : homes.length === 0 ? <div className="panel p-6 text-center text-sm text-[#818c84]">No homes added yet.</div> : <div className="panel divide-y divide-[#edf0eb]">{homes.map((home) => <div key={home.id} className="flex items-center gap-3 px-4 py-4 sm:px-5"><span className="grid h-10 w-10 flex-none place-items-center rounded-md bg-[#eef4e9] text-[#27634f]"><MapPin size={18}/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{home.name}{home.client_name ? <span className="font-normal text-[#78837b]"> · {home.client_name}</span> : null}</p><p className="mt-1 truncate text-xs text-[#839087]">{home.address || "No address"}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${home.active ? "bg-[#eaf2e8] text-[#4d7652]" : "bg-[#f0f1ee] text-[#858d88]"}`}>{home.active ? "Active" : "Inactive"}</span><button className="btn-secondary min-h-10 px-3 text-xs" onClick={() => void toggleHome(home)}>{home.active ? "Deactivate" : "Activate"}</button></div>)}</div>}
    </section>
  </div>;
}
