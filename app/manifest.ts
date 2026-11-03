import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "JITU AI — Human × Intelligence",
    short_name: "JITU AI",
    description: "Your intelligent workspace to think, create and run your business.",
    start_url: "/",
    display: "standalone",
    background_color: "#080d18",
    theme_color: "#080d18",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
