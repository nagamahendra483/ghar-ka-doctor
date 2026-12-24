import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";
import { MuiProvider } from "@/components/mui-provider";

export const metadata: Metadata = {
  title: "Ghar Ka Doctor | Work log",
  description: "Track work time across customer homes.",
  applicationName: "Ghar Ka Doctor",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Work Log", statusBarStyle: "default" },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="theme-color" content="#f6f7f2" /></head><body><MuiProvider><AuthProvider>{children}</AuthProvider></MuiProvider></body></html>;
}
