import type { Metadata, Viewport } from "next";
import "./globals.css";
import Nav from "./nav";
import PwaRegister from "./pwa-register";
import CloudSync from "./cloud-sync";

export const metadata: Metadata = {
  title: {
    default: "JITU AI — Human × Intelligence",
    template: "%s | JITU AI",
  },
  description: "Your intelligent workspace to think, create and run your business.",
  applicationName: "JITU AI",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
    apple: [{ url: "/icon-192.png", type: "image/png", sizes: "192x192" }],
  },
  appleWebApp: {
    capable: true,
    title: "JITU AI",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#f6f7f9",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <PwaRegister />
        <CloudSync />
        <Nav />
        {children}
      </body>
    </html>
  );
}

