const INDIA_ZONE = "Asia/Kolkata";

export function formatTime(value: string | Date, options: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: INDIA_ZONE,
    hour: "numeric",
    minute: "2-digit",
    ...options,
  }).format(new Date(value));
}

export function formatDate(value: string | Date, options: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: INDIA_ZONE,
    day: "numeric",
    month: "short",
    ...options,
  }).format(new Date(value));
}

export function formatDuration(start: string, end: string | null = null) {
  const seconds = Math.max(0, Math.floor(((end ? new Date(end) : new Date()).getTime() - new Date(start).getTime()) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

export function istDateString(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: INDIA_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function istTimestamp(date: string, time: string) {
  return new Date(`${date}T${time}:00+05:30`).toISOString();
}

export function isEditable(entry: { created_at: string }) {
  return Date.now() - new Date(entry.created_at).getTime() <= 24 * 60 * 60 * 1000;
}

export function hoursBetween(start: string, end: string | null) {
  return Math.max(0, ((end ? new Date(end) : new Date()).getTime() - new Date(start).getTime()) / 3_600_000);
}
