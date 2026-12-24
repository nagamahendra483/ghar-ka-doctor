"use client";

import { FormEvent, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Divider, IconButton, InputAdornment, Paper, Stack, TextField, Typography } from "@mui/material";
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

  return <Box component="main" sx={{ minHeight: "100vh", display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1.1fr .9fr" }, bgcolor: "background.default" }}>
    <Box sx={{ display: { xs: "none", lg: "flex" }, minHeight: "100vh", p: { lg: 7, xl: 9 }, flexDirection: "column", justifyContent: "space-between", bgcolor: "primary.dark", color: "common.white", backgroundImage: "radial-gradient(circle at 85% 20%, rgba(217,239,139,.13), transparent 28%), linear-gradient(145deg, #1d483b, #27634f)" }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}><House size={25} color="#d9ef8b"/><Typography variant="subtitle1" sx={{ fontWeight: 900, letterSpacing: ".08em" }}>GHAR KA DOCTOR</Typography></Stack>
      <Box sx={{ maxWidth: 570 }}><Chip icon={<ShieldCheck size={15}/>} label="Private team timekeeping" sx={{ mb: 3, color: "#e8f4ca", bgcolor: "rgba(255,255,255,.1)", fontWeight: 700 }} /><Typography variant="h2" sx={{ fontFamily: "Georgia, serif", fontWeight: 500, lineHeight: 1.08, fontSize: { lg: 54, xl: 66 } }}>Good work deserves a good record.</Typography><Typography sx={{ mt: 3, maxWidth: 430, color: "rgba(255,255,255,.72)", lineHeight: 1.8 }}>One clear view of every visit, every hour, and every home your team takes care of.</Typography></Box>
      <Typography variant="caption" sx={{ color: "rgba(255,255,255,.6)" }}>Work accounted for, in India Standard Time.</Typography>
    </Box>
    <Box sx={{ display: "grid", placeItems: "center", px: { xs: 2, sm: 5 }, py: { xs: 5, sm: 7 } }}>
      <Stack spacing={3} sx={{ width: "100%", maxWidth: 460 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", display: { lg: "none" } }}><House size={24} color="#27634f"/><Typography variant="subtitle1" sx={{ fontWeight: 900, letterSpacing: ".06em" }}>GHAR KA DOCTOR</Typography></Stack>
        <Box><Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: ".12em" }}>Team timekeeping</Typography><Typography variant="h4" sx={{ mt: .5, fontFamily: "Georgia, serif", fontWeight: 600 }}>{signup ? "Create your account" : "Welcome back"}</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>{signup ? "Your account will be created as a worker." : "Sign in to see your work log."}</Typography></Box>
        <Paper component="form" variant="outlined" onSubmit={submit} sx={{ p: { xs: 2.25, sm: 4 }, borderRadius: 3 }}>
          <Stack spacing={2.2}>
            {signup && <TextField id="fullName" label="Full name" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required />}
            <TextField id="email" label="Email address" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <TextField id="password" label="Password" type={showPassword ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} required slotProps={{ htmlInput: { minLength: 6 }, input: { endAdornment: <InputAdornment position="end"><IconButton aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)} edge="end">{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</IconButton></InputAdornment> } }} />
            {(error || authError) && <Alert severity="error" role="alert">{error || authError}</Alert>}
            {message && <Alert severity="success" role="status">{message}</Alert>}
            <Button type="submit" variant="contained" size="large" fullWidth disabled={busy} endIcon={busy ? <CircularProgress size={17} color="inherit"/> : <ArrowRight size={18}/>} sx={{ minHeight: 50 }}>{busy ? "Please wait..." : signup ? "Create account" : "Sign in"}</Button>
          </Stack>
        </Paper>
        <Stack direction="row" spacing={1} sx={{ justifyContent: "center", alignItems: "center", flexWrap: "wrap" }}>
          <Typography variant="body2" color="text.secondary">{signup ? "Already have an account?" : "New to the team?"}</Typography>
          <Button size="small" onClick={() => { setSignup(!signup); setError(""); setMessage(""); }}>{signup ? "Sign in" : "Create worker account"}</Button>
        </Stack>
        <Divider><BriefcaseBusiness size={14}/></Divider>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: "center" }}>Work entries are shown in India Standard Time</Typography>
      </Stack>
    </Box>
  </Box>;
}
