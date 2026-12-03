import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import AnalyticsProvider from "@/components/AnalyticsProvider";
import AppTabBar from "@/components/app/AppTabBar";
import SiteHeader from "@/components/SiteHeader";
import ThemeProvider from "@/components/layout/ThemeProvider";
import PlanProvider from "@/components/PlanProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Formo",
  description: "Your personal AI fitness coach.",
  // Private while testing. docs/deploy.md says what to change before going public.
  robots: { index: false, follow: false },
};

// Lets screens use the safe-area insets around a phone's notch and home bar.
export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AnalyticsProvider />
        <PlanProvider>
          <ThemeProvider>
            <SiteHeader />
            {children}
            <AppTabBar />
          </ThemeProvider>
        </PlanProvider>
      </body>
    </html>
  );
}
