import type { Metadata } from "next";
import { Archivo, Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import SmoothScrollProvider from "@/components/SmoothScrollProvider";
import GrainOverlay from "@/components/GrainOverlay";
import ScrubProgress from "@/components/ScrubProgress";
import ScrubCursor from "@/components/ScrubCursor";
import Nav from "@/components/Nav";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Reelmind — video understanding agent",
  description:
    "Turns a video into timestamped, clickable chapters — each summary checked against the actual transcript before you see it.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${inter.variable} ${plexMono.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-reel text-paper font-body antialiased">
        <SmoothScrollProvider>
          <GrainOverlay />
          <ScrubProgress />
          <ScrubCursor />
          <Nav />
          {children}
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
