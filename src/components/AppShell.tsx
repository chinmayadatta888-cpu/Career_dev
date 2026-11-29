"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Check,
  Compass,
  GraduationCap,
  Gavel,
  Menu,
  PanelTop,
  Sparkles,
  UserRound,
  X,
  ListChecks,
  type LucideIcon,
} from "lucide-react";
import { useCareerContext } from "@/context/CareerContext";
import { CommandPalette } from "@/components/CommandPalette";

type WorkflowItem = { href: string; label: string; icon: LucideIcon; done: boolean; flagship?: boolean };
type AIStatus = "checking" | "ready" | "offline";
const AI_STATUS_KEY = "career_companion_ai_status_v1";

const nextSteps: Record<string, { title: string; label: string; href: string }> = {
  "/": { title: "Your first step is ready", label: "Discover Careers", href: "/careers" },
  "/careers": { title: "Turn a career direction into a baseline", label: "Start Skill Assessment", href: "/assessment" },
  "/assessment": { title: "See which skills need attention", label: "Review Skill Gaps", href: "/skill-gap" },
  "/skill-gap": { title: "Turn the gaps into a practical plan", label: "Generate Your Roadmap", href: "/roadmap" },
  "/roadmap": { title: "Build proof through practical work", label: "Explore Projects", href: "/projects" },
  "/projects": { title: "Keep your momentum visible", label: "Track Progress", href: "/progress" },
  "/progress": { title: "Turn progress into interview confidence", label: "Open Interview Prep", href: "/prep" },
  "/prep": { title: "Pressure-test your candidate packet", label: "Meet the Hiring Committee", href: "/committee" },
  "/committee": { title: "Turn committee feedback into a plan", label: "Review Your Roadmap", href: "/roadmap" },
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { profile, selectedTargetRole, careerRecommendations, assessmentResult, skillGapReport, learningRoadmap,
    projectRecommendations, prepPackage, committeeSession, progress } = useCareerContext();
  const [aiStatus, setAiStatus] = useState<AIStatus>("checking");
  const aiCheckStarted = useRef(false);

  useEffect(() => {
    if (aiCheckStarted.current) return;
    aiCheckStarted.current = true;
    try {
      const cached = window.sessionStorage.getItem(AI_STATUS_KEY);
      if (cached === "ready" || cached === "offline") {
        window.setTimeout(() => setAiStatus(cached), 0);
        return;
      }
    } catch {
      // The per-session health check still works when storage is unavailable.
    }

    void fetch("/api/health/gemini", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { ok?: boolean };
        const status: AIStatus = response.ok && result.ok ? "ready" : "offline";
        setAiStatus(status);
        try { window.sessionStorage.setItem(AI_STATUS_KEY, status); } catch { /* Ignore disabled browser storage. */ }
      })
      .catch(() => {
        setAiStatus("offline");
        try { window.sessionStorage.setItem(AI_STATUS_KEY, "offline"); } catch { /* Ignore disabled browser storage. */ }
      });
  }, []);

  const stages = useMemo<{ heading: string; items: WorkflowItem[] }[]>(() => {
    const matchesSelectedRole = (role: string | undefined) => Boolean(role && selectedTargetRole && role.toLowerCase() === selectedTargetRole.toLowerCase());
    return [
    {
      heading: "STAGE 1 — START",
      items: [{ href: "/", label: "Profile & Import", icon: UserRound, done: Boolean(profile.name.trim() && profile.education.trim()) }],
    },
    {
      heading: "STAGE 2 — DIAGNOSE",
      items: [
        { href: "/careers", label: "Discover Careers", icon: Compass, done: careerRecommendations.length > 0 },
        { href: "/assessment", label: "Skill Assessment", icon: ListChecks, done: matchesSelectedRole(assessmentResult?.targetRole) },
        { href: "/skill-gap", label: "Skill Gap Analysis", icon: ChartNoAxesCombined, done: matchesSelectedRole(skillGapReport?.targetRole) },
      ],
    },
    {
      heading: "STAGE 3 — BUILD",
      items: [
        { href: "/roadmap", label: "AI Roadmap", icon: PanelTop, done: matchesSelectedRole(learningRoadmap?.targetRole) },
        { href: "/projects", label: "Practical Projects", icon: BriefcaseBusiness, done: projectRecommendations.length > 0 },
        { href: "/progress", label: "Progress", icon: BookOpenCheck, done: progress.activityLog.length > 0 },
        { href: "/prep", label: "Interview Prep", icon: GraduationCap, done: matchesSelectedRole(prepPackage?.targetRole) },
      ],
    },
    {
      heading: "STAGE 4 — STRESS-TEST",
      items: [{ href: "/committee", label: "Hiring Committee", icon: Gavel, done: matchesSelectedRole(committeeSession?.targetRole), flagship: true }],
    },
    ];
  }, [profile.name, profile.education, careerRecommendations.length, selectedTargetRole, assessmentResult?.targetRole,
    skillGapReport?.targetRole, learningRoadmap?.targetRole, projectRecommendations.length, progress.activityLog.length,
    prepPackage?.targetRole, committeeSession?.targetRole]);

  const currentStepTitle = stages.flatMap((stage) => stage.items).find((item) => item.href === pathname)?.label ?? "CareerCompass";
  const nextStep = nextSteps[pathname];
  const needsRole = pathname !== "/" && pathname !== "/careers";
  const showNextStep = Boolean(nextStep && profile.name.trim() && (!needsRole || selectedTargetRole) && (pathname !== "/careers" || selectedTargetRole));
  const aiColor = aiStatus === "ready" ? "bg-emerald-500" : aiStatus === "offline" ? "bg-rose-500" : "bg-slate-300 animate-pulse";
  const aiLabel = aiStatus === "ready" ? "AI Ready" : aiStatus === "offline" ? "AI Offline" : "Checking AI";

  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col border-r border-slate-200/80 bg-white px-4 pb-5 pt-6 lg:flex">
      <Link href="/" className="mb-8 flex items-center gap-3 px-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white"><Sparkles size={19} /></span>
        <span><span className="block text-[15px] font-bold tracking-tight">Career<span className="text-indigo-600">Compass</span></span><span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">Your next move, mapped</span></span>
      </Link>
      <nav className="flex flex-col gap-5 overflow-y-auto" aria-label="Career workflow">
        {stages.map((stage) => <div key={stage.heading}>
          <div className="mb-2 px-3 text-[9px] font-bold tracking-[0.14em] text-slate-400">{stage.heading}</div>
          <div className="space-y-1">{stage.items.map(({ href, label, icon: Icon, done, flagship }) => {
            const active = pathname === href || (href !== "/" && pathname.startsWith(href));
            const linkClass = flagship
              ? `group flex items-center gap-2.5 rounded-xl border px-3 py-3 text-[12px] font-semibold transition ${active ? "border-indigo-300 bg-indigo-50 text-indigo-800 shadow-sm" : "border-indigo-100 bg-indigo-50/45 text-slate-700 hover:border-indigo-200 hover:bg-indigo-50"}`
              : `group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[12px] font-medium transition ${active ? "bg-slate-100 text-slate-950" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`;
            return <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => setMobileOpen(false)} className={linkClass}>
              <Icon size={16} strokeWidth={active ? 2.1 : 1.8} className={flagship ? "text-indigo-600" : undefined} />
              <span className="flex-1">{label}</span>
              {flagship && <span className="rounded-full bg-white px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-indigo-700">Flagship</span>}
              {done && <span aria-label="Complete" className={`flex h-4 w-4 items-center justify-center rounded-full ${flagship ? "bg-emerald-100 text-emerald-700" : "bg-emerald-50 text-emerald-700"}`}><Check size={10} strokeWidth={3} /></span>}
            </Link>;
          })}</div>
        </div>)}
      </nav>
      <div className="mt-auto border-t border-slate-100 pt-4"><div className="rounded-xl bg-slate-50 p-3.5"><div className="text-[11px] font-semibold text-slate-800">A little progress adds up.</div><p className="mt-1 text-[10px] leading-4 text-slate-500">One clear next step is enough for today.</p></div><div className="mt-3 flex items-center gap-2.5 px-1"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-800">{profile.name ? profile.name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase() : "ST"}</span><div className="min-w-0"><div className="truncate text-[11px] font-semibold">{profile.name || "Your workspace"}</div><div className="truncate text-[9px] text-slate-400">{profile.education || "Student profile"}</div></div></div></div>
    </aside>

    <div className="lg:pl-[260px]">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[64px] max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-7 xl:px-10">
          <div className="flex min-w-0 items-center gap-3"><button type="button" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} onClick={() => setMobileOpen((open) => !open)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 lg:hidden">{mobileOpen ? <X size={18} /> : <Menu size={18} />}</button><div className="truncate text-[13px] font-semibold text-slate-900">{currentStepTitle}</div></div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3"><CommandPalette />{selectedTargetRole && <span className="hidden max-w-[32vw] truncate rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-semibold text-slate-600 sm:inline-block">{selectedTargetRole}</span>}<span className="hidden items-center gap-1.5 text-[10px] font-medium text-slate-500 sm:inline-flex" title={aiLabel} aria-label={aiLabel}><span className={`h-2 w-2 rounded-full ${aiColor}`} />{aiLabel}</span></div>
        </div>
        {mobileOpen && <nav aria-label="Mobile career workflow" className="max-h-[70vh] space-y-4 overflow-y-auto border-t border-slate-100 bg-white p-4 lg:hidden">{stages.map((stage) => <div key={stage.heading}><div className="mb-1.5 px-2 text-[9px] font-bold tracking-[0.14em] text-slate-400">{stage.heading}</div><div className="grid grid-cols-2 gap-1">{stage.items.map(({ href, label, icon: Icon, done, flagship }) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 rounded-lg px-2.5 py-2.5 text-[10px] font-medium ${pathname === href ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:bg-slate-50"}`}><Icon size={14} />{label}{flagship && <span className="ml-auto rounded-full bg-indigo-50 px-1.5 py-0.5 text-[7px] font-bold uppercase text-indigo-700">Flagship</span>}{done && <Check size={12} className="ml-auto shrink-0 text-emerald-600" />}</Link>)}</div></div>)}</nav>}
      </header>
      <main className="mx-auto min-h-[calc(100vh-64px)] max-w-[1500px] px-4 py-7 sm:px-7 sm:py-9 xl:px-10">{children}{showNextStep && nextStep && <NextStepFooter {...nextStep} />}</main>
    </div>
  </div>;
}

function NextStepFooter({ title, label, href }: { title: string; label: string; href: string }) {
  return <section className="mx-auto mt-9 flex max-w-6xl flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="Next step"><div><div className="text-[9px] font-bold uppercase tracking-[0.13em] text-slate-400">Next Step →</div><h2 className="mt-1 text-sm font-semibold text-slate-900">{title}</h2></div><Link href={href} className="button-primary h-10">{label}<ArrowRight size={14} /></Link></section>;
}
