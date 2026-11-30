import type { Metadata } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { siteUrl } from "@/lib/site";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "PullUp: book a driveway near the action", template: "%s | PullUp" },
  description: "Book a local's driveway a short walk from Auckland concerts, games and events. Hosts approve every booking.",
  openGraph: { siteName: "PullUp", locale: "en_NZ", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${jakarta.variable} ${geistMono.variable} min-h-screen antialiased`}>
        <SiteHeader />
        <main>{children}</main>
      </body>
    </html>
  );
}
