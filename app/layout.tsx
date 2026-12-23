import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const font = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font" });
export const metadata: Metadata = { title: { default: "Our Research Group", template: "%s | Our Research Group" }, description: "Track research projects from topic to publication.", robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={font.variable}><body>{children}</body></html>;
}
