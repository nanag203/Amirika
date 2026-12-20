import "./globals.css";
import Nav from "@/components/Nav";
import SWRegister from "@/components/SWRegister";
import SmoothScroll from "@/components/SmoothScroll";

export const metadata = {
  title: "Amirika — Free fitness for everyone",
  description: "Track your runs, walks and rides. Hit your goals. Keep your streak. Free.",
  manifest: "/manifest.json",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  appleWebApp: { capable: true, title: "Amirika", statusBarStyle: "black-translucent" },
};

export const viewport = {
  themeColor: "#0B0F0D",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <SWRegister />
        <SmoothScroll />
        <main className="shell">{children}</main>
        <Nav />
      </body>
    </html>
  );
}
