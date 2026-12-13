"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, Clock3, Pencil, Plus, Trash2, X } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabase";
import type { Home, TimeEntry } from "@/lib/types";
import { formatDate, formatDuration, formatTime, isEditable, istDateString, istTimestamp } from "@/lib/time";

function inputValue(iso: string) {
  const date = new Date(new Date(iso).getTime() + 330 * 60_000);
  return { date: date.toISOString().slice(0, 10), time: date.toISOString().slice(11, 16) };
}

export default function HistoryPage() {
  const { profile } = useAuth();
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [homes, setHomes] = useState<Home[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showManual, setShowManual] = useState(false);
  const [editEntry, setEditEntry] = useState<TimeEntry | null>(null);
  const [homeId, setHomeId] = useState("");
  const [date, setDate] = useState(istDateString());
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [notes, setNotes] = useState("");
  const homeMap = useMemo(() => new Map(homes.map((home) => [home.id, home])), [homes]);

  async function load() {
    if (!supabase || !profile) return;
    setLoading(true); setError("");
    const [entryResult, homeResult] = await Promise.all([
      supabase.from("time_entries").select("*").eq("worker_id", profile.id).order("start_time", { ascending: false }).limit(200),
      supabase.from("homes").select("id,name,address,client_name,active").order("name"),
    ]);
    if (entryResult.error || homeResult.error) setError("Could not load history. Please check your connection and try again.");
    else { setEntries((entryResult.data || []) as TimeEntry[]); setHomes((homeResult.data || []) as Home[]); }
    setLoading(false);
  }
  useEffect(() => { void load(); }, [profile?.id]);

  function openManual() {
    setEditEntry(null); setDate(istDateString()); setStartTime("09:00"); setEndTime("10:00"); setNotes(""); setHomeId(homes.find((home) => home.active)?.id || ""); setShowManual(true);
  }
  function openEdit(entry: TimeEntry) {
    const start = inputValue(entry.start_time);
    const end = entry.end_time ? inputValue(entry.end_time) : { date: start.date, time: "" };
    setEditEntry(entry); setDate(start.date); setStartTime(start.time); setEndTime(end.time); setNotes(entry.notes || ""); setHomeId(entry.home_id); setShowManual(true);
  }

  async function saveEntry(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !profile || !homeId) return;
    const start = istTimestamp(date, startTime);
    const end = istTimestamp(date, endTime);
    if (new Date(end) <= new Date(start)) { setError("End time must be after start time."); return; }
    if (new Date(start) > new Date()) { setError("A work entry cannot start in the future."); return; }
    setBusy(true); setError(""); setNotice("");
    const values = { home_id: homeId, start_time: start, end_time: end, notes: notes.trim() || null };
    const result = editEntry
      ? await supabase.from("time_entries").update(values).eq("id", editEntry.id)
      : await supabase.from("time_entries").insert({ ...values, worker_id: profile.id, approved: false });
    setBusy(false);
    if (result.error) setError(result.error.message);
    else { setShowManual(false); setEditEntry(null); setNotice(editEntry ? "Entry updated." : "Manual entry added."); await load(); }
  }

  async function deleteEntry(entry: TimeEntry) {
    if (!supabase || !window.confirm("Delete this work entry? This cannot be undone.")) return;
    setError(""); setNotice("");
    const { error: deleteError } = await supabase.from("time_entries").delete().eq("id", entry.id);
    if (deleteError) setError(deleteError.message); else { setNotice("Entry deleted."); await load(); }
  }

  return <div className="mx-auto max-w-[1050px] animate-rise">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-bold text-[#748079]">Your work log</p><h1 className="mt-1 font-serif text-[32px] leading-tight sm:text-[38px]">History</h1></div><button onClick={openManual} className="btn-primary"><Plus size={17}/>Manual entry</button></div>
    {error && <p role="alert" className="mb-4 rounded-md border border-[#f1cfc7] bg-[#fff7f4] p-3 text-sm text-[#9f4635]">{error}</p>}
    {notice && <p role="status" className="mb-4 rounded-md border border-[#d6e5cb] bg-[#f5faef] p-3 text-sm text-[#42643c]">{notice}</p>}
    {showManual && <form onSubmit={saveEntry} className="panel mb-6 p-4 sm:p-6"><div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-extrabold uppercase tracking-[.13em] text-[#7b867f]">{editEntry ? "Edit visit" : "Forgot to log?"}</p><h2 className="mt-1 font-serif text-[22px]">{editEntry ? "Update entry" : "Add a manual entry"}</h2></div><button type="button" title="Close" aria-label="Close form" onClick={() => setShowManual(false)} className="grid h-9 w-9 place-items-center rounded-md text-[#748079] hover:bg-[#f4f6f2]"><X size={18}/></button></div><div className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><label className="label" htmlFor="manual-home">Customer home</label><select className="field" id="manual-home" value={homeId} onChange={(event) => setHomeId(event.target.value)} required><option value="" disabled>Select a home</option>{homes.filter((home) => home.active || home.id === editEntry?.home_id).map((home) => <option key={home.id} value={home.id}>{home.name}</option>)}</select></div><div><label className="label" htmlFor="entry-date">Date</label><input id="entry-date" type="date" className="field" value={date} onChange={(event) => setDate(event.target.value)} required/></div><div><label className="label" htmlFor="entry-notes">Notes <span className="normal-case tracking-normal text-[#9ca69e]">(optional)</span></label><input id="entry-notes" className="field" placeholder="Work completed" value={notes} onChange={(event) => setNotes(event.target.value)}/></div><div><label className="label" htmlFor="start-time">Start time · IST</label><input id="start-time" type="time" className="field" value={startTime} onChange={(event) => setStartTime(event.target.value)} required/></div><div><label className="label" htmlFor="end-time">End time · IST</label><input id="end-time" type="time" className="field" value={endTime} onChange={(event) => setEndTime(event.target.value)} required/></div></div><div className="mt-5 flex flex-wrap gap-2"><button className="btn-primary" disabled={busy || !homeId}><Check size={17}/>{busy ? "Saving..." : editEntry ? "Save changes" : "Add entry"}</button><button type="button" className="btn-secondary" onClick={() => setShowManual(false)}>Cancel</button></div></form>}
    <div className="mb-4 flex items-center gap-2 text-xs text-[#818c84]"><CalendarDays size={15}/>Times shown in Asia/Kolkata · entries are editable for 24 hours unless approved</div>
    {loading ? <div className="panel grid min-h-[180px] place-items-center text-sm text-[#7e8981]">Loading your entries...</div> : entries.length === 0 ? <div className="panel grid min-h-[180px] place-items-center px-6 text-center"><div><Clock3 className="mx-auto text-[#8a978e]"/><p className="mt-3 font-bold">No entries yet</p><p className="mt-1 text-sm text-[#818c84]">Start a timer or add a visit manually.</p></div></div> : <div className="panel divide-y divide-[#edf0eb]">{entries.map((entry) => { const editable = isEditable(entry) && !entry.approved; return <article key={entry.id} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5"><div className="grid h-10 w-10 flex-none place-items-center rounded-md bg-[#eef4e9] text-[#27634f]"><Clock3 size={18}/></div><div className="min-w-[155px] flex-1"><p className="text-sm font-bold">{homeMap.get(entry.home_id)?.name || "Customer home"}</p><p className="mt-1 text-xs text-[#7d8880]">{formatDate(entry.start_time, { year: "numeric" })} · {formatTime(entry.start_time)}{entry.end_time ? ` - ${formatTime(entry.end_time)}` : " · running"}</p>{entry.notes && <p className="mt-1 text-xs text-[#68746d]">{entry.notes}</p>}</div><div className="mr-1 text-right"><p className="text-sm font-bold tabular-nums">{formatDuration(entry.start_time, entry.end_time)}</p><p className={`mt-1 text-[10px] font-bold uppercase tracking-wide ${entry.approved ? "text-[#4d8653]" : "text-[#89938c]"}`}>{entry.approved ? "Approved" : "Pending"}</p></div>{editable && <div className="flex gap-1"><button title="Edit entry" aria-label="Edit entry" onClick={() => openEdit(entry)} className="grid h-10 w-10 place-items-center rounded-md text-[#65726a] hover:bg-[#f1f5ef]"><Pencil size={16}/></button><button title="Delete entry" aria-label="Delete entry" onClick={() => void deleteEntry(entry)} className="grid h-10 w-10 place-items-center rounded-md text-[#a34c3a] hover:bg-[#fff1ed]"><Trash2 size={16}/></button></div>}</article>; })}</div>}
  </div>;
}
