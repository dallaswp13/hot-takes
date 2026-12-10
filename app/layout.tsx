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
        {/* iOS home-screen apps report a viewport shorter than the screen, which leaves a gap under the
            tab bar. In standalone mode the app owns the whole screen, so size the shell to it. */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){function s(){var st=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;var h=st?Math.max(window.innerHeight,(Math.abs(window.orientation)===90?screen.width:screen.height)):window.innerHeight;document.documentElement.style.setProperty('--app-h',h+'px')}s();window.addEventListener('resize',s);window.addEventListener('orientationchange',function(){setTimeout(s,300)});document.addEventListener('visibilitychange',s)})();` }} />
        {/* Solid strip under the iPhone status bar so scrolling content never slides beneath the clock. */}
        <div aria-hidden className="fixed top-0 inset-x-0 z-50 bg-[#0b0b0c]" style={{ height: "env(safe-area-inset-top)" }} />
        {children}
      </body>
    </html>
  );
}
