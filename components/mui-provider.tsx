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
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    MuiTextField: { defaultProps: { fullWidth: true, size: "small" } },
  },
});

export function MuiProvider({ children }: { children: React.ReactNode }) {
  return <ThemeProvider theme={theme}><CssBaseline />{children}</ThemeProvider>;
}
