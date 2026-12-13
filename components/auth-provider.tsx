"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import type { Profile } from "@/lib/types";
import { supabase } from "@/lib/supabase";

type AuthState = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({ session: null, profile: null, loading: true, error: null, refreshProfile: async () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadProfile(userId: string) {
    if (!supabase) return;
    const { data, error: profileError } = await supabase.from("profiles").select("id,full_name,role,trade,active").eq("id", userId).maybeSingle();
    if (profileError) setError(profileError.message);
    else if (!data) setError("Your account profile is not set up yet. Ask your admin to check the Supabase profile.");
    else if (!data.active) setError("This account is inactive. Contact your admin for access.");
    else {
      setProfile(data as Profile);
      setError(null);
    }
  }

  async function refreshProfile() {
    if (session?.user.id) await loadProfile(session.user.id);
  }

  useEffect(() => {
    if (!supabase) {
      setError("Add your Supabase URL and anon key to .env.local, then restart the app.");
      setLoading(false);
      return;
    }
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      if (data.session) await loadProfile(data.session.user.id);
      if (alive) setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setError(null);
        setLoading(false);
      } else {
        setLoading(true);
        window.setTimeout(() => {
          if (alive) void loadProfile(nextSession.user.id).finally(() => setLoading(false));
        }, 0);
      }
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return <AuthContext.Provider value={{ session, profile, loading, error, refreshProfile }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
