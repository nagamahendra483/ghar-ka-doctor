"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, CircularProgress, Paper, Stack, Typography } from "@mui/material";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { session, profile, loading, error } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && !session) router.replace("/"); }, [loading, session, router]);
  if (loading || (session && !profile && !error)) return <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", bgcolor: "background.default" }}><Stack spacing={2} sx={{ alignItems: "center" }}><CircularProgress size={30} /><Typography color="text.secondary">Loading your workspace</Typography></Stack></Box>;
  if (!session) return <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", bgcolor: "background.default" }}><Stack spacing={2} sx={{ alignItems: "center" }}><CircularProgress size={26} /><Typography color="text.secondary">Taking you to sign in...</Typography></Stack></Box>;
  if (error || !profile) return <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", p: 2, bgcolor: "background.default" }}><Paper variant="outlined" sx={{ width: "100%", maxWidth: 480, p: { xs: 2.5, sm: 4 }, borderRadius: 2 }}><Typography variant="h5" sx={{ mb: 2, fontWeight: 800 }}>Account needs attention</Typography><Alert severity="error">{error || "Your profile could not be loaded."}</Alert></Paper></Box>;
  return <AppShell>{children}</AppShell>;
}
