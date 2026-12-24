"use client";

import { createTheme, CssBaseline, ThemeProvider } from "@mui/material";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#27634f", dark: "#1d483b", light: "#eaf2e8", contrastText: "#ffffff" },
    secondary: { main: "#d9ef8b", contrastText: "#1d483b" },
    error: { main: "#b44b39" },
    success: { main: "#4d7652" },
    warning: { main: "#a16a1a" },
    background: { default: "#f6f7f2", paper: "#ffffff" },
    text: { primary: "#18231f", secondary: "#748079" },
    divider: "#e3e8e1",
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: '"Avenir Next", Avenir, "Trebuchet MS", sans-serif',
    button: { fontWeight: 700, textTransform: "none" },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 46, borderRadius: 8, letterSpacing: "0" }, contained: { boxShadow: "0 7px 18px rgba(39,99,79,.12)" }, outlined: { borderColor: "#dde5dc", boxShadow: "0 3px 12px rgba(31,48,39,.025)" } } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none", borderRadius: 14, boxShadow: "0 14px 34px rgba(31,48,39,.055), 0 2px 8px rgba(31,48,39,.025)" }, outlined: { borderColor: "#e3e8e1" } } },
    MuiTextField: { defaultProps: { fullWidth: true, size: "small" } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 8, backgroundColor: "#fff", "&.Mui-focused": { boxShadow: "0 0 0 3px rgba(39,99,79,.08)" } }, input: { minHeight: "22px", paddingTop: 13, paddingBottom: 13 } } },
    MuiToggleButton: { styleOverrides: { root: { borderRadius: "8px !important", borderColor: "#dde5dc", textTransform: "none", fontWeight: 700 } } },
    MuiListItemButton: { styleOverrides: { root: { borderRadius: 8 } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 999, fontWeight: 750 } } },
  },
});

export function MuiProvider({ children }: { children: React.ReactNode }) {
  return <ThemeProvider theme={theme}><CssBaseline />{children}</ThemeProvider>;
}
