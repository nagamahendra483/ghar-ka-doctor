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

const drawerWidth = 256;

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
        { href: "/app", label: "Live dashboard", icon: <House size={18} /> },
        { href: "/app/entries", label: "Time entries", icon: <Clock3 size={18} /> },
        { href: "/app/reports", label: "Reports", icon: <BarChart3 size={18} /> },
        { href: "/app/manage", label: "People & homes", icon: <Users size={18} /> },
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
      <Toolbar sx={{ minHeight: "72px !important", px: 2.5, gap: 1.5 }}>
        <Avatar variant="rounded" sx={{ bgcolor: "secondary.main", color: "primary.dark", width: 40, height: 40 }}>
          <Wrench size={20} />
        </Avatar>
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 900, letterSpacing: ".07em", lineHeight: 1.2 }}>GHAR KA DOCTOR</Typography>
          <Typography variant="caption" color="text.secondary">Work time</Typography>
        </Box>
      </Toolbar>
      <Divider />
      <Box sx={{ px: 2, py: 2 }}>
        <Chip size="small" label={isAdmin ? "Business admin" : profile?.trade || "Worker"} color={isAdmin ? "primary" : "default"} />
        <Typography variant="body2" sx={{ mt: 1, fontWeight: 700 }}>{profile?.full_name || "Team member"}</Typography>
      </Box>
      <Divider />
      <List sx={{ px: 1.25, py: 1.5 }}>
        {links.map((item) => {
          const selected = pathname === item.href || (item.href !== "/app" && pathname.startsWith(`${item.href}/`));
          return (
            <ListItemButton
              key={item.href}
              component={Link}
              href={item.href}
              selected={selected}
              onClick={() => setMobileOpen(false)}
              sx={{ minHeight: 48, mb: 0.5, borderRadius: 1.5, color: selected ? "primary.dark" : "text.secondary", "&.Mui-selected": { bgcolor: "#eaf2e8", color: "primary.dark" }, "&.Mui-selected:hover": { bgcolor: "#e3eee0" } }}
            >
              <ListItemIcon sx={{ minWidth: 38, color: "inherit" }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} sx={{ "& .MuiListItemText-primary": { fontSize: 14, fontWeight: selected ? 750 : 600 } }} />
            </ListItemButton>
          );
        })}
      </List>
      <Box sx={{ mt: "auto", p: 2 }}>
        <Divider sx={{ mb: 1.5 }} />
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
          <Typography variant="caption" color="text.secondary">Times shown in IST</Typography>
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
      <AppBar position="fixed" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: "divider", zIndex: (value) => value.zIndex.drawer + 1, ml: { md: `${drawerWidth}px` }, width: { md: `calc(100% - ${drawerWidth}px)` } }}>
        <Toolbar sx={{ minHeight: "64px !important", gap: 1.5 }}>
          {isMobile && <IconButton aria-label="Open navigation" onClick={() => setMobileOpen(true)} edge="start"><Menu size={21} /></IconButton>}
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
      <Box component="main" sx={{ ml: { md: `${drawerWidth}px` }, pt: { xs: 10, md: 11 }, px: { xs: 2, sm: 3, lg: 4 }, pb: { xs: 4, md: 6 }, minHeight: "100vh" }}>
        {children}
      </Box>
    </Box>
  );
}
