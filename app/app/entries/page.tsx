"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Check, CheckCheck, Clock3, Pencil, Trash2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Home, Profile, TimeEntry } from "@/lib/types";
import { formatDate, formatDuration, formatTime, istTimestamp } from "@/lib/time";

function inputValue(iso: string) {
  const date = new Date(new Date(iso).getTime() + 330 * 60_000);
  return { date: date.toISOString().slice(0, 10), time: date.toISOString().slice(11, 16) };
}

export default function EntriesPage() {
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [workers, setWorkers] = useState<Profile[]>([]);
  const [homes, setHomes] = useState<Home[]>([]);
  const [workerId, setWorkerId] = useState("all");
  const [homeIdFilter, setHomeIdFilter] = useState("all");
  const [approval, setApproval] = useState("all");
  const [editEntry, setEditEntry] = useState<TimeEntry | null>(null);
  const [editWorker, setEditWorker] = useState("");
  const [editHome, setEditHome] = useState("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const workerMap = useMemo(() => new Map(workers.map((worker) => [worker.id, worker])), [workers]);
  const homeMap = useMemo(() => new Map(homes.map((home) => [home.id, home])), [homes]);

  async function load() {
    if (!supabase) return;
    setLoading(true); setError("");
    let query = supabase.from("time_entries").select("*").order("start_time", { ascending: false }).limit(500);
    if (workerId !== "all") query = query.eq("worker_id", workerId);
    if (homeIdFilter !== "all") query = query.eq("home_id", homeIdFilter);
    if (approval === "approved") query = query.eq("approved", true);
    if (approval === "pending") query = query.eq("approved", false);
    const [entryResult, workerResult, homeResult] = await Promise.all([
      query,
      supabase.from("profiles").select("id,full_name,role,trade,active").order("full_name"),
      supabase.from("homes").select("id,name,address,client_name,active").order("name"),
    ]);
    if (entryResult.error || workerResult.error || homeResult.error) setError("Could not load entries. Confirm your admin access.");
    else { setEntries((entryResult.data || []) as TimeEntry[]); setWorkers((workerResult.data || []) as Profile[]); setHomes((homeResult.data || []) as Home[]); }
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);
  useEffect(() => { void load(); }, [workerId, homeIdFilter, approval]);

  function openEdit(entry: TimeEntry) {
    const start = inputValue(entry.start_time); const end = entry.end_time ? inputValue(entry.end_time) : { date: start.date, time: "" };
    setEditEntry(entry); setEditWorker(entry.worker_id); setEditHome(entry.home_id); setStartDate(start.date); setStartTime(start.time); setEndDate(end.date); setEndTime(end.time); setNotes(entry.notes || ""); setError("");
  }
  async function saveEdit(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !editEntry) return;
    const start = istTimestamp(startDate, startTime);
    const end = endTime ? istTimestamp(endDate, endTime) : null;
    if (end && new Date(end) < new Date(start)) { setError("End time must be after start time."); return; }
    setBusy(true); setError("");
    const { error: saveError } = await supabase.from("time_entries").update({ worker_id: editWorker, home_id: editHome, start_time: start, end_time: end, notes: notes.trim() || null }).eq("id", editEntry.id);
    setBusy(false);
    if (saveError) setError(saveError.message); else { setEditEntry(null); setNotice("Entry updated."); await load(); }
  }
  async function approve(entry: TimeEntry) {
    if (!supabase) return;
    const { error: updateError } = await supabase.from("time_entries").update({ approved: !entry.approved }).eq("id", entry.id);
    if (updateError) setError(updateError.message); else { setNotice(entry.approved ? "Approval removed." : "Entry approved."); await load(); }
  }
  async function deleteEntry(entry: TimeEntry) {
    if (!supabase || !window.confirm("Delete this time entry permanently?")) return;
    const { error: deleteError } = await supabase.from("time_entries").delete().eq("id", entry.id);
    if (deleteError) setError(deleteError.message); else { setNotice("Entry deleted."); await load(); }
  }

  return <div className="mx-auto max-w-[1150px] animate-rise">
    <div className="mb-7"><p className="text-sm font-bold text-[#748079]">Review, update and approve</p><h1 className="mt-1 font-serif text-[32px] leading-tight sm:text-[38px]">Time entries</h1></div>
    {error && <p role="alert" className="mb-4 rounded-md border border-[#f1cfc7] bg-[#fff7f4] p-3 text-sm text-[#9f4635]">{error}</p>}
    {notice && <p role="status" className="mb-4 rounded-md border border-[#d6e5cb] bg-[#f5faef] p-3 text-sm text-[#42643c]">{notice}</p>}
    <section className="panel mb-5 p-4"><div className="grid gap-3 sm:grid-cols-3"><div><label className="label" htmlFor="entry-worker">Worker</label><select className="field" id="entry-worker" value={workerId} onChange={(event) => setWorkerId(event.target.value)}><option value="all">All workers</option>{workers.filter((worker) => worker.role === "worker").map((worker) => <option key={worker.id} value={worker.id}>{worker.full_name}</option>)}</select></div><div><label className="label" htmlFor="entry-home">Home</label><select className="field" id="entry-home" value={homeIdFilter} onChange={(event) => setHomeIdFilter(event.target.value)}><option value="all">All homes</option>{homes.map((home) => <option key={home.id} value={home.id}>{home.name}</option>)}</select></div><div><label className="label" htmlFor="entry-approval">Approval</label><select className="field" id="entry-approval" value={approval} onChange={(event) => setApproval(event.target.value)}><option value="all">All entries</option><option value="pending">Pending approval</option><option value="approved">Approved</option></select></div></div></section>
    {editEntry && <form onSubmit={saveEdit} className="panel mb-5 p-4 sm:p-5"><div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[.13em] text-[#7b867f]">Administrator edit</p><h2 className="mt-1 font-serif text-[22px]">Update entry</h2></div><button type="button" title="Close" aria-label="Close edit" onClick={() => setEditEntry(null)} className="grid h-9 w-9 place-items-center rounded-md text-[#748079]"><X size={18}/></button></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><div><label className="label" htmlFor="edit-worker">Worker</label><select className="field" id="edit-worker" value={editWorker} onChange={(event) => setEditWorker(event.target.value)}>{workers.map((worker) => <option key={worker.id} value={worker.id}>{worker.full_name}</option>)}</select></div><div><label className="label" htmlFor="edit-home">Home</label><select className="field" id="edit-home" value={editHome} onChange={(event) => setEditHome(event.target.value)}>{homes.map((home) => <option key={home.id} value={home.id}>{home.name}</option>)}</select></div><div><label className="label" htmlFor="edit-notes">Notes</label><input id="edit-notes" className="field" value={notes} onChange={(event) => setNotes(event.target.value)}/></div><div><label className="label" htmlFor="edit-start-date">Start date · IST</label><input id="edit-start-date" type="date" className="field" value={startDate} onChange={(event) => setStartDate(event.target.value)} required/></div><div><label className="label" htmlFor="edit-start-time">Start time · IST</label><input id="edit-start-time" type="time" className="field" value={startTime} onChange={(event) => setStartTime(event.target.value)} required/></div><div className="grid grid-cols-2 gap-2"><div><label className="label" htmlFor="edit-end-date">End date</label><input id="edit-end-date" type="date" className="field" value={endDate} onChange={(event) => setEndDate(event.target.value)} disabled={!endTime}/></div><div><label className="label" htmlFor="edit-end-time">End time</label><input id="edit-end-time" type="time" className="field" value={endTime} onChange={(event) => setEndTime(event.target.value)}/></div></div></div><div className="mt-4 flex gap-2"><button className="btn-primary" disabled={busy}><Check size={17}/>{busy ? "Saving..." : "Save entry"}</button><button type="button" className="btn-secondary" onClick={() => setEditEntry(null)}>Cancel</button></div></form>}
    <p className="mb-3 text-xs text-[#818c84]">Showing up to 500 most recent entries · times in Asia/Kolkata</p>
    {loading ? <div className="panel grid min-h-[150px] place-items-center text-sm text-[#7e8981]">Loading entries...</div> : entries.length === 0 ? <div className="panel grid min-h-[150px] place-items-center text-sm text-[#7e8981]">No entries match these filters.</div> : <div className="panel divide-y divide-[#edf0eb]">{entries.map((entry) => <article key={entry.id} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5"><span className={`grid h-10 w-10 flex-none place-items-center rounded-md ${entry.end_time ? "bg-[#eef4e9] text-[#27634f]" : "bg-[#fff3df] text-[#93621c]"}`}><Clock3 size={18}/></span><div className="min-w-[155px] flex-1"><p className="text-sm font-bold">{workerMap.get(entry.worker_id)?.full_name || "Worker"}<span className="font-normal text-[#7d8880]"> · {homeMap.get(entry.home_id)?.name || "Home"}</span></p><p className="mt-1 text-xs text-[#7d8880]">{formatDate(entry.start_time, { year: "numeric" })} · {formatTime(entry.start_time)}{entry.end_time ? ` - ${formatTime(entry.end_time)}` : " · running"} · {formatDuration(entry.start_time, entry.end_time)}</p>{entry.notes && <p className="mt-1 truncate text-xs text-[#68746d]">{entry.notes}</p>}</div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${entry.approved ? "bg-[#eaf2e8] text-[#4d7652]" : "bg-[#f0f1ee] text-[#858d88]"}`}>{entry.approved ? "Approved" : "Pending"}</span><div className="flex gap-1"><button title="Edit entry" aria-label="Edit entry" onClick={() => openEdit(entry)} className="grid h-10 w-10 place-items-center rounded-md text-[#65726a] hover:bg-[#f1f5ef]"><Pencil size={16}/></button><button disabled={!entry.end_time} title={entry.approved ? "Remove approval" : "Approve entry"} aria-label={entry.approved ? "Remove approval" : "Approve entry"} onClick={() => void approve(entry)} className="grid h-10 w-10 place-items-center rounded-md text-[#43824d] hover:bg-[#eef5eb] disabled:opacity-40"><CheckCheck size={17}/></button><button title="Delete entry" aria-label="Delete entry" onClick={() => void deleteEntry(entry)} className="grid h-10 w-10 place-items-center rounded-md text-[#a34c3a] hover:bg-[#fff1ed]"><Trash2 size={16}/></button></div></article>)}</div>}
  </div>;
}
