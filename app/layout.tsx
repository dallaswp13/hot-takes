import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hot Takes",
  description: "Beach Long's food tier list",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Hot Takes", statusBarStyle: "black-translucent" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png?v=2", sizes: "192x192" }], apple: "/apple-touch-icon.png?v=2" },
};

export const viewport: Viewport = { themeColor: "#0b0b0c", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* Solid strip under the iPhone status bar so scrolling content never slides beneath the clock. */}
        <div aria-hidden className="fixed top-0 inset-x-0 z-50 bg-[#0b0b0c]" style={{ height: "env(safe-area-inset-top)" }} />
        {children}
      </body>
    </html>
  );
}
