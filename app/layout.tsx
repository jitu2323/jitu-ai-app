import type { Metadata, Viewport } from "next";
import "./globals.css";
import Nav from "./nav";
import PwaRegister from "./pwa-register";
import CloudSync from "./cloud-sync";

export const metadata: Metadata = {
  title: "JITU AI",
  description: "Your AI assistant for small business",
  applicationName: "JITU AI",
  appleWebApp: {
    capable: true,
    title: "JITU AI",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#f59e0b",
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