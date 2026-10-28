import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "JITU AI",
    short_name: "JITU AI",
    description: "Your AI assistant for small business",
    start_url: "/",
    display: "standalone",
    background_color: "#07070a",
    theme_color: "#f59e0b",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}