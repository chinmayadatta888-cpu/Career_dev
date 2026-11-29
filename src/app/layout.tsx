import type { Metadata } from "next";
import "./globals.css";
import { CareerProvider } from "@/context/CareerContext";
import { ToastProvider } from "@/context/ToastContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AppShell } from "@/components/AppShell";

const themeBootScript = `try { var savedTheme = localStorage.getItem("career_theme_v1"); document.documentElement.dataset.theme = savedTheme === "midnight" ? "midnight" : "bento"; } catch (_) { document.documentElement.dataset.theme = "bento"; }`;

export const metadata: Metadata = {
  title: "CareerCompass — Your next move, mapped",
  description: "A practical career development workspace for students and new graduates.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeBootScript }} /></head>
      <body className="min-h-full font-sans">
        <ThemeProvider><ToastProvider><CareerProvider><AppShell>{children}</AppShell></CareerProvider></ToastProvider></ThemeProvider>
      </body>
    </html>
  );
}
