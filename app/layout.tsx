import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

const heading = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-heading", display: "swap" });
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "SDM Nusantara · Pelatihan, Seminar, dan Workshop SDM se-Indonesia", template: "%s · SDM Nusantara" },
  description: "Cari dan daftar pelatihan, seminar, workshop, webinar, dan sertifikasi SDM dari penyelenggara terverifikasi di seluruh Indonesia.",
  openGraph: { siteName: "SDM Nusantara", locale: "id_ID", type: "website" },
};
export const viewport: Viewport = { themeColor: "#0f172a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${heading.variable} ${body.variable}`}>
      <body className="flex min-h-screen flex-col">
        <a href="#isi" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">Lewati ke konten</a>
        <Navbar />
        <main id="isi" className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
