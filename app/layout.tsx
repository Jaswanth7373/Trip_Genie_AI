import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = { title: "TripGenie AI – Your Intelligent Personal Travel Concierge", description: "Describe your trip in plain language and get a budget-aware, weather-aware itinerary for India." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#195c4e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body className="font-sans"><Navbar /><main>{children}</main><Footer /></body></html>
  );
}
