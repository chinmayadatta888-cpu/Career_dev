"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BarChart3, CheckCircle2, Clock3, LoaderCircle, RefreshCw, Sparkles, Target, TrendingUp, TriangleAlert } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ProfileRequired } from "@/components/ProfileRequired";
import { useCareerContext } from "@/context/CareerContext";
import { useTheme } from "@/context/ThemeContext";
import type { MissingSkillItem, SkillGapReport } from "@/types/career";

const filters = ["All", "Critical", "Important", "Nice-to-have"] as const;
type PriorityFilter = (typeof filters)[number];

export default function SkillGapPage() {
  const { chartPalette } = useTheme();
  const { profile, hydrated, selectedTargetRole, setSelectedTargetRole, careerRecommendations, assessmentResult, skillGapReport, setSkillGapReport, githubVerification, resumeProjects } = useCareerContext();
  const [customRole, setCustomRole] = useState("");
  const [filter, setFilter] = useState<PriorityFilter>("All");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const roleInitialized = useRef(false);
  const lastObservedRole = useRef<string | null>(selectedTargetRole);
  const report = skillGapReport?.targetRole.toLowerCase() === selectedTargetRole?.toLowerCase() ? skillGapReport : null;

  const generate = useCallback(async () => {
    if (!selectedTargetRole) return;
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/skill-gap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ profile, targetRole: selectedTargetRole, assessmentResult, githubVerification, resumeProjects }) });
      const data = await response.json() as { report?: SkillGapReport; error?: string };
      if (!response.ok || !data.report) throw new Error(data.error || "We couldn’t analyse your skill gaps.");
      setSkillGapReport(data.report);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn’t analyse your skill gaps."); }
    finally { setLoading(false); }
  }, [selectedTargetRole, profile, assessmentResult, githubVerification, resumeProjects, setSkillGapReport]);

  useEffect(() => {
    if (!hydrated) return;
    let roleChangeTimeout: number | undefined;
    if (!roleInitialized.current) {
      roleInitialized.current = true;
      lastObservedRole.current = selectedTargetRole;
      return;
    }
    if (selectedTargetRole !== lastObservedRole.current) {
      lastObservedRole.current = selectedTargetRole;
      if (selectedTargetRole && !report) roleChangeTimeout = window.setTimeout(() => void generate(), 0);
    }
    return () => { if (roleChangeTimeout !== undefined) window.clearTimeout(roleChangeTimeout); };
  }, [hydrated, selectedTargetRole, report, generate]);

  const visibleSkills = useMemo(() => report?.missingSkills.filter((item) => filter === "All" || item.priority === filter) ?? [], [report, filter]);
  const chartData = useMemo(() => (report?.missingSkills ?? []).slice(0, 8).map((item) => ({ skill: item.skill, current: item.currentLevel, required: item.requiredLevel })), [report]);
  const totalHours = report?.missingSkills.reduce((sum, item) => sum + item.estimatedHours, 0) ?? 0;

  return <ProfileRequired><div className="mx-auto max-w-6xl">
    <div className="flex flex-wrap items-end justify-between gap-5"><div><div className="flex items-center gap-2 text-xs font-semibold text-accent"><BarChart3 size={15} /> SKILL GAP ANALYSIS</div><h1 className="mt-3 text-3xl font-semibold tracking-tight text-primary sm:text-[34px]">See what connects you to the goal</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Map your current skills against the capabilities your target role needs.</p></div>{selectedTargetRole && <button type="button" onClick={() => void generate()} disabled={loading} className="btn-secondary inline-flex h-10 items-center gap-2 rounded-xl border border-subtle bg-surface px-3.5 text-xs font-semibold text-secondary shadow-sm transition hover:border-accent-border hover:text-accent disabled:opacity-60">{loading ? <LoaderCircle size={14} className="animate-spin" /> : <RefreshCw size={14} />} Re-analyse gaps</button>}</div>

    {!selectedTargetRole ? <section className="mt-8 rounded-2xl bento-card p-6 shadow-sm sm:p-8"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent"><Target size={20} /></div><h2 className="mt-4 text-xl font-semibold">Choose a target role to continue</h2><p className="mt-2 max-w-xl text-sm leading-6 text-muted">We’ll compare your current skills with what your selected role needs. You can also use your assessment results to improve the analysis.</p>{careerRecommendations.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{careerRecommendations.map((item) => <button key={item.id} type="button" onClick={() => setSelectedTargetRole(item.title)} className="btn-primary rounded-lg border border-subtle px-3 py-2 text-xs font-medium text-secondary hover:border-accent-border hover:bg-accent-soft hover:text-accent">{item.title}</button>)}</div>}<div className="mt-5 flex flex-col gap-2 sm:flex-row"><input value={customRole} onChange={(event) => setCustomRole(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && customRole.trim()) setSelectedTargetRole(customRole.trim()); }} placeholder="e.g. AI Engineer" className="h-11 min-w-0 flex-1 rounded-xl border border-subtle px-3.5 text-sm outline-none placeholder:text-muted focus:border-accent-border focus:ring-4 focus:ring-accent-soft" /><button type="button" disabled={!customRole.trim()} onClick={() => setSelectedTargetRole(customRole.trim())} className="btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-secondary-fg hover:bg-accent-hover disabled:bg-muted">Use this role <ArrowRight size={14} /></button></div></section> : <>

    {error && <div role="alert" className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-warning-border bg-warning-soft px-4 py-3 sm:flex-row sm:items-center"><div className="flex items-start gap-2.5"><TriangleAlert size={16} className="mt-0.5 shrink-0 text-warning" /><div><div className="text-xs font-semibold text-warning">Analysis could not be completed</div><p className="mt-1 text-xs leading-5 text-warning">{error}</p></div></div><button type="button" onClick={() => void generate()} className="shrink-0 rounded-lg bg-surface px-3 py-2 text-xs font-semibold text-warning shadow-sm">Try again</button></div>}

    {loading && !report && <div role="status" className="mt-7 space-y-4"><p className="text-xs font-medium text-muted">Analyzing your profile, resume, GitHub evidence, and role gaps…</p><div className="animate-pulse space-y-5"><div className="grid gap-4 sm:grid-cols-3"><div className="h-24 rounded-2xl bg-hover" /><div className="h-24 rounded-2xl bg-hover" /><div className="h-24 rounded-2xl bg-hover" /></div><div className="h-48 rounded-2xl bg-hover" /><div className="h-80 rounded-2xl bg-hover" /></div></div>}

    {selectedTargetRole && !report && !loading && !error && <div className="mt-7 rounded-2xl border border-dashed border-strong bg-surface p-8 text-center"><div className="text-sm font-semibold text-primary">Your role-matched gap report is ready to create</div><p className="mx-auto mt-2 max-w-md text-xs leading-5 text-muted">We’ll include your assessment, resume projects, and public repository languages when available.</p><button type="button" onClick={() => void generate()} className="btn-primary mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-secondary-fg hover:bg-accent-hover"><Sparkles size={14} />Analyze My Skill Gaps</button></div>}

    {report && <>
      <section className="mt-7 grid gap-3 sm:grid-cols-3"><MetricCard icon={<TrendingUp size={17} />} label="Role readiness" value={`${report.readinessScore}%`} accent="indigo" /><MetricCard icon={<Target size={17} />} label="Skills to develop" value={String(report.missingSkills.length)} accent="amber" /><MetricCard icon={<Clock3 size={17} />} label="Estimated learning time" value={`${totalHours} hrs`} accent="emerald" /></section>
      <section className="mt-4 rounded-2xl border border-accent-border bg-accent-soft/60 p-5 sm:p-6"><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-accent"><Sparkles size={17} /></span><div><div className="text-[10px] font-bold uppercase tracking-[0.14em] text-accent">Your biggest opportunity</div><p className="mt-1.5 text-sm leading-6 text-secondary">{report.identifiedGapSummary}</p><div className="mt-3 text-xs font-semibold text-accent-hover">Start here: <span className="font-medium">{report.recommendedNextStep}</span></div></div></div></section>

      <section className="mt-5 rounded-2xl bento-card p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">Current level vs. role benchmark</h2><p className="mt-1 text-xs text-muted">Top competencies ordered by priority</p></div><div className="text-[10px] text-muted">0–100 skill level</div></div><div className="mt-4 h-[320px] w-full" role="img" aria-label="Grouped bar chart comparing current proficiency and role proficiency for top skills"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 4 }} barGap={5}><CartesianGrid stroke={chartPalette.grid} horizontal={false} /><XAxis type="number" domain={[0, 100]} tick={{ fill: chartPalette.tick, fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis type="category" dataKey="skill" width={128} tick={{ fill: chartPalette.tick, fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ backgroundColor: chartPalette.tooltipBg, borderColor: chartPalette.tooltipBorder, color: chartPalette.tooltipText, borderRadius: 12, fontSize: 11 }} labelStyle={{ color: chartPalette.tooltipText }} cursor={{ fill: chartPalette.grid }} /><Legend wrapperStyle={{ fontSize: 11, color: chartPalette.tick }} /><Bar dataKey="current" name="Current proficiency" fill={chartPalette.primary} radius={[0, 4, 4, 0]} barSize={10} /><Bar dataKey="required" name="Role proficiency" fill={chartPalette.secondary} radius={[0, 4, 4, 0]} barSize={10} /></BarChart></ResponsiveContainer></div></section>

      <section className="mt-5 rounded-2xl bento-card p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-semibold">Skills you already bring</h2><p className="mt-1 text-xs text-muted">Existing knowledge is a strong place to build from.</p></div><span className="rounded-full bg-success-soft px-2.5 py-1 text-[10px] font-semibold text-success">{report.existingSkills.length} skills</span></div>{report.existingSkills.length ? <div className="mt-4 flex flex-wrap gap-2">{report.existingSkills.map((item) => <span key={`${item.skill}-${item.status}`} title={item.category} className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[10px] font-medium ${item.status === "Verified" ? "border-success-border bg-success-soft text-success" : "border-subtle bg-subtle text-secondary"}`}><CheckCircle2 size={12} />{item.skill}<span className="opacity-65">· {item.status === "Verified" ? "Evidence-backed" : "Self-reported"}</span></span>)}</div> : <p className="mt-4 text-xs text-muted">Add skills to your profile so your next analysis can account for them.</p>}</section>

      <section className="mt-7"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><h2 className="text-lg font-semibold tracking-tight">Skills to develop</h2><p className="mt-1 text-xs text-muted">Focus first on the capabilities that unlock the most progress.</p></div><div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter skills by priority">{filters.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${filter === item ? "bg-secondary-fill text-secondary-fg" : "border border-subtle bg-surface text-muted hover:text-primary"}`}>{item}</button>)}</div></div><div className="mt-4 grid gap-3 xl:grid-cols-2">{visibleSkills.map((item) => <MissingSkillCard key={item.skill} item={item} />)}</div>{visibleSkills.length === 0 && <div className="mt-4 rounded-xl border border-subtle bg-surface p-8 text-center text-xs text-muted">No skills in this priority group.</div>}</section>

      <div className="mt-7 flex flex-col justify-between gap-4 rounded-2xl bg-secondary-fill p-5 text-secondary-fg sm:flex-row sm:items-center sm:p-6"><div><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-success"><CheckCircle2 size={13} /> Ready for your next step</div><h2 className="mt-2 text-base font-semibold">Turn your skill gaps into a weekly plan</h2><p className="mt-1 text-xs text-muted">Your roadmap will reflect your role, available time, and learning goals.</p></div><Link href="/roadmap" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-surface px-4 text-xs font-semibold text-primary transition hover:bg-accent-soft">Generate personalised AI roadmap <ArrowUpRight size={14} /></Link></div>
    </>}
    </>}
  </div></ProfileRequired>;
}

function MetricCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: string; accent: "indigo" | "amber" | "emerald" }) {
  const colors = { indigo: "bg-accent-soft text-accent", amber: "bg-warning-soft text-warning", emerald: "bg-success-soft text-success" };
  return <div className="rounded-2xl bento-card p-4 shadow-sm"><div className="flex items-center gap-3"><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${colors[accent]}`}>{icon}</span><div className="min-w-0"><div className="text-[10px] font-medium text-muted">{label}</div><div className="mt-1 text-lg font-semibold text-primary">{value}</div></div></div></div>;
}

function MissingSkillCard({ item }: { item: MissingSkillItem }) {
  const priorityStyle = item.priority === "Critical" ? "border border-danger-border bg-danger-soft text-danger" : "border border-subtle/70 bg-hover text-secondary";
  return <article className="rounded-2xl bento-card p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold text-primary">{item.skill}</h3><span className={`rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-wider ${priorityStyle}`}>{item.priority}</span></div><div className="mt-1.5 text-[10px] font-medium text-muted">{item.category}</div></div><span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-subtle px-2.5 py-1.5 text-[10px] font-semibold text-secondary"><Clock3 size={12} /> ~{item.estimatedHours} hrs</span></div><div className="mt-4"><div className="flex items-center justify-between text-[10px]"><span className="text-muted">Current <strong className="text-secondary">{item.currentLevel}%</strong></span><span className="text-muted">Required <strong className="text-success">{item.requiredLevel}%</strong></span></div><div className="relative mt-2 h-2 overflow-hidden rounded-full bg-hover"><div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${item.currentLevel}%` }} /><div className="absolute inset-y-0 w-0.5 bg-success" style={{ left: `${item.requiredLevel}%` }} /></div></div><p className="mt-4 text-xs leading-5 text-secondary">{item.whyItMatters}</p></article>;
}
