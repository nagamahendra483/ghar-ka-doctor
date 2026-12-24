import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ghar Ka Doctor Work Log",
    short_name: "Work Log",
    description: "Track time at customer homes.",
    start_url: "/app/",
    display: "standalone",
    background_color: "#f6f7f2",
    theme_color: "#f6f7f2",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
