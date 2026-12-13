import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { ink: "#18231f", moss: "#27634f", lime: "#d9ef8b", paper: "#f6f7f2", coral: "#ef785d" } } },
  plugins: [],
};
export default config;
