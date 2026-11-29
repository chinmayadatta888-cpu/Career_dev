import type { Metadata } from "next";
import "./globals.css";
import { CareerProvider } from "@/context/CareerContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "CareerCompass — Your next move, mapped",
  description: "A practical career development workspace for students and new graduates.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full font-sans">
        <CareerProvider><AppShell>{children}</AppShell></CareerProvider>
      </body>
    </html>
  );
}
