import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "JITU AI — Human × Intelligence",
    short_name: "JITU AI",
    description: "Your intelligent workspace to think, create and run your business.",
    id: "/",
    start_url: "/retail",
    scope: "/",
    display: "standalone",
    background_color: "#070916",
    theme_color: "#070916",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}

