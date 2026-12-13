import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GrandGPT — GTA VI & Series AI",
    short_name: "GrandGPT",
    description:
      "AI chatbot dedicated to GTA 6 (Leonida & Vice City) and all GTA titles with live web search, video guides, and screenshot vision.",
    start_url: "/",
    display: "standalone",
    background_color: "#090514",
    theme_color: "#FF2E93",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon?size=192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon?size=192",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon?size=512",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
