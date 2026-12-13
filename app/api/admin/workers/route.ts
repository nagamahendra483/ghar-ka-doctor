import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return NextResponse.json({ error: "Server Supabase configuration is incomplete." }, { status: 500 });

  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return NextResponse.json({ error: "Sign in as an admin to add a worker." }, { status: 401 });

  const authClient = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data: { user }, error: authError } = await authClient.auth.getUser(authorization.slice(7));
  if (authError || !user) return NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 });

  const adminClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: caller } = await adminClient.from("profiles").select("role,active").eq("id", user.id).maybeSingle();
  if (!caller || caller.role !== "admin" || !caller.active) return NextResponse.json({ error: "Admin access is required." }, { status: 403 });

  let body: { email?: string; full_name?: string; trade?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const email = body.email?.trim().toLowerCase();
  const fullName = body.full_name?.trim();
  const trade = body.trade?.trim();
  if (!email || !fullName || !trade || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email, full name, and trade." }, { status: 400 });
  }

  const { data, error } = await adminClient.auth.admin.inviteUserByEmail(email, { data: { full_name: fullName, trade } });
  if (error || !data.user) return NextResponse.json({ error: error?.message ?? "Could not invite worker." }, { status: 400 });
  const { error: profileError } = await adminClient.from("profiles").update({ full_name: fullName, trade, role: "worker", active: true }).eq("id", data.user.id);
  if (profileError) return NextResponse.json({ error: `Invite sent, but profile update failed: ${profileError.message}` }, { status: 500 });
  return NextResponse.json({ ok: true });
}
