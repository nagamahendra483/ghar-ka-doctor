"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AppBar,
  Avatar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { BarChart3, Clock3, History, House, LogOut, Menu, Users, Wrench } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabase";

const drawerWidth = 272;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"), { noSsr: true });
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = profile?.role === "admin";
  const links = isAdmin
    ? [
        { href: "/app", label: "Live board", icon: <House size={18} /> },
        { href: "/app/entries", label: "Entries", icon: <Clock3 size={18} /> },
        { href: "/app/reports", label: "Reports", icon: <BarChart3 size={18} /> },
        { href: "/app/manage", label: "Manage", icon: <Users size={18} /> },
      ]
    : [
        { href: "/app", label: "My work", icon: <House size={18} /> },
        { href: "/app/history", label: "History", icon: <History size={18} /> },
      ];

  async function signOut() {
    await supabase?.auth.signOut();
    router.replace("/");
  }

  const navigation = (
    <Box sx={{ display: "flex", height: "100%", flexDirection: "column", bgcolor: "background.paper" }}>
      <Toolbar sx={{ minHeight: "86px !important", px: 2.5, gap: 1.5 }}>
        <Avatar variant="rounded" sx={{ bgcolor: "secondary.main", color: "primary.dark", width: 44, height: 44, borderRadius: 2.5 }}>
          <Wrench size={20} />
        </Avatar>
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 900, letterSpacing: ".07em", lineHeight: 1.2 }}>GHAR KA DOCTOR</Typography>
          <Typography variant="caption" color="text.secondary">Work time</Typography>
        </Box>
      </Toolbar>
      <Divider />
      <Box sx={{ px: 2.75, py: 2.2 }}>
        <Typography variant="caption" sx={{ display: "block", mb: 1.25, color: "text.secondary", fontWeight: 800, letterSpacing: ".12em" }}>WORKSPACE</Typography>
      </Box>
      <List sx={{ px: 1.25, py: 0 }}>
        {links.map((item) => {
          const selected = pathname === item.href || (item.href !== "/app" && pathname.startsWith(`${item.href}/`));
          return (
            <ListItemButton
              key={item.href}
              component={Link}
              href={item.href}
              selected={selected}
              onClick={() => setMobileOpen(false)}
              sx={{ minHeight: 52, mb: 0.75, px: 1.5, borderRadius: 2, color: selected ? "primary.dark" : "text.secondary", "&.Mui-selected": { bgcolor: "#eaf2e8", color: "primary.dark", boxShadow: "inset 0 0 0 1px rgba(39,99,79,.035)" }, "&.Mui-selected:hover": { bgcolor: "#e3eee0" } }}
            >
              <ListItemIcon sx={{ minWidth: 38, color: "inherit" }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} sx={{ "& .MuiListItemText-primary": { fontSize: 14, fontWeight: selected ? 750 : 600 } }} />
            </ListItemButton>
          );
        })}
      </List>
      <Box sx={{ mt: "auto", p: 1.5 }}>
        <Divider sx={{ mb: 1.5 }} />
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", mx: 0.5, mb: 0.5, p: 1.25, border: "1px solid #edf0eb", borderRadius: 2.5, bgcolor: "#fbfcf8" }}>
          <Avatar sx={{ width: 40, height: 40, bgcolor: "#eee7dc", color: "#805a3b", fontSize: 13, fontWeight: 800 }}>
            {profile?.full_name?.charAt(0)?.toUpperCase() || "T"}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 800 }}>{profile?.full_name || "Team member"}</Typography>
            <Typography variant="caption" color="text.secondary" noWrap>{isAdmin ? "Administrator" : profile?.trade || "Worker"}</Typography>
          </Box>
          <Tooltip title="Sign out">
            <IconButton aria-label="Sign out" onClick={() => void signOut()} size="small" sx={{ minWidth: 40, minHeight: 40 }}>
              <LogOut size={18} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar position="fixed" color="inherit" elevation={0} sx={{ display: { xs: "block", md: "none" }, borderBottom: 1, borderColor: "divider", zIndex: (value) => value.zIndex.drawer + 1 }}>
        <Toolbar sx={{ minHeight: "64px !important", gap: 1.5 }}>
          <IconButton aria-label="Open navigation" onClick={() => setMobileOpen(true)} edge="start"><Menu size={21} /></IconButton>
          <Typography variant="subtitle1" sx={{ flex: 1, fontWeight: 750 }}>{links.find((item) => pathname === item.href || (item.href !== "/app" && pathname.startsWith(`${item.href}/`)))?.label || "Work log"}</Typography>
          <Chip size="small" variant="outlined" label={isAdmin ? "ADMIN" : "WORKER"} sx={{ fontWeight: 800, letterSpacing: ".04em" }} />
          <Tooltip title="Sign out">
            <IconButton aria-label="Sign out" onClick={() => void signOut()} sx={{ minWidth: 44, minHeight: 44 }}><LogOut size={19} /></IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>
      <Drawer
        variant={isMobile ? "temporary" : "permanent"}
        open={isMobile ? mobileOpen : true}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{ "& .MuiDrawer-paper": { boxSizing: "border-box", width: drawerWidth, borderRight: 1, borderColor: "divider" } }}
      >
        {navigation}
      </Drawer>
      <Box component="main" sx={{ ml: { md: `${drawerWidth}px` }, pt: { xs: 10, md: 8 }, px: { xs: 2, sm: 3, lg: 5, xl: 7 }, pb: { xs: 5, md: 8 }, minHeight: "100vh", backgroundImage: "radial-gradient(rgba(24,35,31,.028) .65px, transparent .65px)", backgroundSize: "8px 8px" }}>
        {children}
      </Box>
    </Box>
  );
}
