import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";
import "./marketing.css";

export const metadata: Metadata = {
  title: "AutoLead AI | Growth Command",
  description: "Autonomous advertising and lead operations for local service businesses.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3105"),
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body><ThemeProvider attribute="class" defaultTheme="system" enableSystem>{children}</ThemeProvider></body>
    </html>
  );
}