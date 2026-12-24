"use client";

import { useEffect, useMemo, useState } from "react";
import { Alert, Button, MenuItem, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { Download, FileBarChart2, Filter, RotateCw } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Home, Profile, TimeEntry } from "@/lib/types";
import { formatDate, formatDuration, hoursBetween, istDateString } from "@/lib/time";

type GroupRow = { key: string; label: string; detail: string; visits: number; hours: number };
function dateOffset(days: number) {
  const date = new Date(`${istDateString()}T00:00:00+05:30`);
  date.setUTCDate(date.getUTCDate() + days);
  return istDateString(date);
}
function csvCell(value: string | number) { return `"${String(value).replaceAll('"', '""')}"`; }

export default function ReportsPage() {
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [workers, setWorkers] = useState<Profile[]>([]);
  const [homes, setHomes] = useState<Home[]>([]);
  const [from, setFrom] = useState(dateOffset(-6));
  const [to, setTo] = useState(istDateString());
  const [workerId, setWorkerId] = useState("all");
  const [homeId, setHomeId] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState<"worker" | "home" | "date">("worker");

  async function load() {
    if (!supabase) return;
    if (from > to) { setError("Start date must be on or before end date."); setLoading(false); return; }
    setLoading(true); setError("");
    const after = new Date(`${from}T00:00:00+05:30`).toISOString();
    const before = new Date(new Date(`${to}T00:00:00+05:30`).getTime() + 24 * 60 * 60 * 1000).toISOString();
    let query = supabase.from("time_entries").select("*").gte("start_time", after).lt("start_time", before).order("start_time", { ascending: false });
    if (workerId !== "all") query = query.eq("worker_id", workerId);
    if (homeId !== "all") query = query.eq("home_id", homeId);
    const [entryResult, workerResult, homeResult] = await Promise.all([
      query,
      supabase.from("profiles").select("id,full_name,role,trade,active").order("full_name"),
      supabase.from("homes").select("id,name,address,client_name,active").order("name"),
    ]);
    if (entryResult.error || workerResult.error || homeResult.error) setError("Reports could not be loaded. Confirm this account has admin access.");
    else { setEntries((entryResult.data || []) as TimeEntry[]); setWorkers((workerResult.data || []) as Profile[]); setHomes((homeResult.data || []) as Home[]); }
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);
  const workerMap = useMemo(() => new Map(workers.map((worker) => [worker.id, worker])), [workers]);
  const homeMap = useMemo(() => new Map(homes.map((home) => [home.id, home])), [homes]);
  const totalHours = entries.reduce((sum, entry) => sum + hoursBetween(entry.start_time, entry.end_time), 0);
  const grouped = useMemo(() => {
    const rows = new Map<string, GroupRow>();
    for (const entry of entries) {
      let key = ""; let label = ""; let detail = "";
      if (view === "worker") { const worker = workerMap.get(entry.worker_id); key = entry.worker_id; label = worker?.full_name || "Worker"; detail = worker?.trade || "No trade set"; }
      if (view === "home") { const home = homeMap.get(entry.home_id); key = entry.home_id; label = home?.name || "Customer home"; detail = home?.client_name || home?.address || "No address"; }
      if (view === "date") { key = entry.start_time.slice(0, 10); label = formatDate(entry.start_time, { weekday: "short", year: "numeric" }); detail = "Visits started"; }
      const current = rows.get(key) || { key, label, detail, visits: 0, hours: 0 };
      current.visits += 1; current.hours += hoursBetween(entry.start_time, entry.end_time); rows.set(key, current);
    }
    return [...rows.values()].sort((a, b) => b.hours - a.hours);
  }, [entries, view, workerMap, homeMap]);

  function exportCsv() {
    const lines = [["Date (IST)", "Worker", "Trade", "Home", "Start (IST)", "End (IST)", "Hours", "Notes", "Approved"].map(csvCell).join(",")];
    for (const entry of entries) {
      const worker = workerMap.get(entry.worker_id); const home = homeMap.get(entry.home_id);
      lines.push([formatDate(entry.start_time, { year: "numeric" }), worker?.full_name || "Worker", worker?.trade || "", home?.name || "Customer home", new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" }).format(new Date(entry.start_time)), entry.end_time ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" }).format(new Date(entry.end_time)) : "Running", hoursBetween(entry.start_time, entry.end_time).toFixed(2), entry.notes || "", entry.approved ? "Yes" : "No"].map(csvCell).join(","));
    }
    const blob = new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `work-report-${from}-to-${to}.csv`; anchor.click(); URL.revokeObjectURL(url);
  }

  return <div className="mx-auto max-w-[1150px] animate-rise">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-bold text-[#748079]">Hours, where they happen</p><h1 className="mt-1 font-serif text-[32px] leading-tight sm:text-[38px]">Reports</h1></div><Button variant="contained" onClick={exportCsv} disabled={loading || entries.length === 0} startIcon={<Download size={17}/>} sx={{ minHeight: 46 }}>Export CSV</Button></div>
    {error && <Alert severity="error" className="mb-4" onClose={() => setError("")}>{error}</Alert>}
    <Paper component="section" variant="outlined" sx={{ mb: 3, p: { xs: 2, sm: 2.5 }, borderRadius: 2 }}><Stack spacing={2}><Typography variant="subtitle1" sx={{ display: "flex", alignItems: "center", gap: 1, fontWeight: 800 }}><Filter size={17}/>Report filters</Typography><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.2fr_1.2fr_auto]"><TextField id="from" label="From · IST" type="date" value={from} onChange={(event) => setFrom(event.target.value)} slotProps={{ inputLabel: { shrink: true } }}/><TextField id="to" label="To · IST" type="date" value={to} onChange={(event) => setTo(event.target.value)} slotProps={{ inputLabel: { shrink: true } }}/><TextField select id="worker-filter" label="Worker" value={workerId} onChange={(event) => setWorkerId(event.target.value)}><MenuItem value="all">All workers</MenuItem>{workers.filter((worker) => worker.role === "worker").map((worker) => <MenuItem key={worker.id} value={worker.id}>{worker.full_name}</MenuItem>)}</TextField><TextField select id="home-filter" label="Home" value={homeId} onChange={(event) => setHomeId(event.target.value)}><MenuItem value="all">All homes</MenuItem>{homes.map((home) => <MenuItem key={home.id} value={home.id}>{home.name}</MenuItem>)}</TextField><Button variant="outlined" onClick={() => void load()} startIcon={<RotateCw size={16}/>} sx={{ minHeight: 44, alignSelf: { lg: "center" } }}>Apply</Button></div></Stack></Paper>
    <div className="mb-5 grid gap-3 sm:grid-cols-2"><Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}><Typography variant="overline" color="text.secondary" sx={{ fontWeight: 800 }}>Total hours</Typography><Typography variant="h4" sx={{ mt: .5, fontFamily: "Georgia, serif", fontVariantNumeric: "tabular-nums" }}>{totalHours.toFixed(1)} <Typography component="span" variant="body1" color="text.secondary">hrs</Typography></Typography></Paper><Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}><Typography variant="overline" color="text.secondary" sx={{ fontWeight: 800 }}>Work entries</Typography><Typography variant="h4" sx={{ mt: .5, fontFamily: "Georgia, serif", fontVariantNumeric: "tabular-nums" }}>{entries.length}</Typography></Paper></div>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[.13em] text-[#7b867f]">Breakdown</p><h2 className="mt-1 font-serif text-[23px]">Hours by</h2></div><ToggleButtonGroup exclusive size="small" value={view} onChange={(_, value: "worker" | "home" | "date" | null) => value && setView(value)} aria-label="Group report by" sx={{ minHeight: 44, "& .MuiToggleButton-root": { minHeight: 44, px: 2, textTransform: "capitalize" } }}><ToggleButton value="worker">Worker</ToggleButton><ToggleButton value="home">Home</ToggleButton><ToggleButton value="date">Date</ToggleButton></ToggleButtonGroup></div>
    {loading ? <div className="panel grid min-h-[150px] place-items-center text-sm text-[#7e8981]">Loading report...</div> : grouped.length === 0 ? <div className="panel grid min-h-[150px] place-items-center text-sm text-[#7e8981]"><div className="text-center"><FileBarChart2 className="mx-auto mb-2"/>No work entries match these filters.</div></div> : <div className="panel divide-y divide-[#edf0eb]">{grouped.map((row) => <div key={row.key} className="flex items-center gap-3 px-4 py-4 sm:px-5"><span className="grid h-10 w-10 flex-none place-items-center rounded-md bg-[#eef4e9] text-[#27634f]"><FileBarChart2 size={18}/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{row.label}</p><p className="mt-1 truncate text-xs text-[#7c8780]">{row.detail} · {row.visits} {row.visits === 1 ? "entry" : "entries"}</p></div><p className="font-mono text-lg font-bold tabular-nums">{row.hours.toFixed(1)}<span className="ml-1 text-xs font-semibold text-[#89938c]">h</span></p></div>)}</div>}
  </div>;
}
