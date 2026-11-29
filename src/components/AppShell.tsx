"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpenCheck,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Compass,
  FlaskConical,
  GraduationCap,
  Lightbulb,
  ListChecks,
  Menu,
  PanelTop,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { useCareerContext } from "@/context/CareerContext";

const navItems = [
  { href: "/", label: "My profile", icon: UserRound },
  { href: "/careers", label: "Discover careers", icon: Compass },
  { href: "/assessment", label: "Skill assessment", icon: ListChecks, step: "02" },
  { href: "/skill-gap", label: "Skill gap analysis", icon: ChartNoAxesCombined, step: "02" },
  { href: "/roadmap", label: "AI roadmap", icon: PanelTop, step: "03" },
  { href: "/projects", label: "Practical projects", icon: BriefcaseBusiness, step: "04" },
  { href: "/progress", label: "Progress tracker", icon: BookOpenCheck, step: "03" },
  { href: "/prep", label: "Opportunity prep", icon: GraduationCap, step: "04" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { profile, selectedTargetRole, loadDemoProfile } = useCareerContext();
  const activeRole = selectedTargetRole || "No role selected yet";
  const [aiStatus, setAiStatus] = useState<"checking" | "ready" | "offline">("checking");
  const [aiError, setAiError] = useState("");
  const checkedOnMount = useRef(false);
  const checkAiStatus = useCallback(async () => {
    setAiStatus("checking");
    setAiError("");
    try {
      const response = await fetch("/api/health/gemini", { cache: "no-store" });
      const result = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) throw new Error(result.error || "Gemini is not available right now.");
      setAiStatus("ready");
    } catch (error) {
      setAiStatus("offline");
      setAiError(error instanceof Error ? error.message : "Gemini is not available right now.");
    }
  }, []);

  useEffect(() => {
    if (checkedOnMount.current) return;
    checkedOnMount.current = true;
    void checkAiStatus();
  }, [checkAiStatus]);

  return (
    <div className="min-h-screen bg-[#f5f7fa] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[258px] flex-col border-r border-slate-200/80 bg-white px-4 pb-5 pt-6 lg:flex">
        <Link href="/" className="mb-9 flex items-center gap-3 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200"><Sparkles size={20} /></span>
          <span><span className="block text-[15px] font-bold tracking-tight">Career<span className="text-indigo-600">Compass</span></span><span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Your next move, mapped</span></span>
        </Link>
        <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</div>
        <nav className="flex flex-col gap-1" aria-label="Main navigation">
          {navItems.map(({ href, label, icon: Icon, step }) => {
            const active = pathname === href || (href !== "/" && pathname.startsWith(href));
            return <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => setMobileOpen(false)} className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}>
              <Icon size={17} strokeWidth={active ? 2.2 : 1.8} /><span className="flex-1">{label}</span>{step && <span className="text-[10px] font-semibold text-slate-400">{step}</span>}
            </Link>;
          })}
        </nav>
        <div className="mt-7 border-t border-slate-100 pt-5">
          <div className="flex items-center gap-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400"><FlaskConical size={13} /> Labs / Extras</div>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5"><span className="text-[12px] font-medium text-slate-500">More tools coming</span><span className="rounded-md bg-white px-1.5 py-1 text-[9px] font-bold text-slate-400 shadow-sm">SOON</span></div>
        </div>
        <div className="mt-auto rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4">
          <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-white text-indigo-600"><Lightbulb size={16} /></div>
          <div className="text-[12px] font-semibold text-slate-800">A little progress adds up.</div>
          <p className="mt-1 text-[11px] leading-5 text-slate-500">Make space for one small career step this week.</p>
        </div>
        <div className="mt-4 flex items-center gap-3 border-t border-slate-100 px-2 pt-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">{profile.name ? profile.name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase() : "ST"}</div>
          <div className="min-w-0 flex-1"><div className="truncate text-xs font-semibold">{profile.name || "Your workspace"}</div><div className="truncate text-[10px] text-slate-400">{profile.education || "Student profile"}</div></div>
        </div>
      </aside>

      <div className="lg:pl-[258px]">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
          <div className="mx-auto flex h-[68px] max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-7 xl:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} onClick={() => setMobileOpen((open) => !open)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 lg:hidden">{mobileOpen ? <X size={18} /> : <Menu size={18} />}</button>
              <div className="hidden min-w-0 sm:block"><span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Your target role</span><div className="max-w-[240px] truncate text-[13px] font-semibold text-slate-800">{activeRole}</div></div>
              <div className="min-w-0 sm:hidden"><span className="block truncate text-[13px] font-semibold">{selectedTargetRole || "CareerCompass"}</span></div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {!profile.name && <span className="hidden text-xs text-slate-400 md:block">Start with your profile</span>}
              <button type="button" onClick={() => void checkAiStatus()} disabled={aiStatus === "checking"} title={aiError || (aiStatus === "ready" ? "Gemini is responding" : "Click to retry the Gemini connection")} aria-live="polite" className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[10px] font-semibold transition disabled:cursor-wait sm:px-3 ${aiStatus === "ready" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : aiStatus === "offline" ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100" : "border-slate-200 bg-slate-50 text-slate-500"}`}><span className={`h-1.5 w-1.5 rounded-full ${aiStatus === "ready" ? "bg-emerald-500" : aiStatus === "offline" ? "bg-rose-500" : "animate-pulse bg-slate-400"}`} />{aiStatus === "ready" ? "AI Ready" : aiStatus === "offline" ? "AI Offline" : "Checking AI"}</button>
              <button type="button" onClick={loadDemoProfile} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 sm:px-3.5 sm:text-xs"><Sparkles size={14} className="text-indigo-600" /><span className="hidden sm:inline">Load demo profile</span><span className="sm:hidden">Demo</span></button>
              <div className="hidden h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-800 md:flex">{profile.name ? profile.name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase() : "ST"}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-slate-100 px-4 py-2 lg:hidden">
            <span className="shrink-0 text-[10px] font-semibold text-slate-400">ROLE</span><span className="min-w-0 truncate text-xs font-medium text-slate-700">{activeRole}</span>
          </div>
          {mobileOpen && <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-1 border-t border-slate-100 bg-white p-3 sm:grid-cols-3">{navItems.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium ${pathname === href ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"}`}><Icon size={15} />{label}</Link>)}</nav>}
        </header>
        <main className="mx-auto min-h-[calc(100vh-68px)] max-w-[1500px] px-4 py-7 sm:px-7 sm:py-9 xl:px-10">{children}</main>
      </div>
    </div>
  );
}
