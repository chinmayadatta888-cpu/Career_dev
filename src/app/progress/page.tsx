"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Activity, ArrowRight, BarChart3, BookOpenCheck, BriefcaseBusiness, Check, CheckCircle2, Clock3, Flag, GraduationCap, ListChecks, Target, UserRound } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ProfileRequired } from "@/components/ProfileRequired";
import { useCareerContext } from "@/context/CareerContext";
import { useTheme } from "@/context/ThemeContext";
import type { ActivityLogItem } from "@/types/career";

export default function ProgressPage() {
  const { chartPalette } = useTheme();
  const { profile, selectedTargetRole, assessmentResult, skillGapReport, learningRoadmap, projectRecommendations, progress } = useCareerContext();
  const roadmap = learningRoadmap?.targetRole.toLowerCase() === selectedTargetRole?.toLowerCase() ? learningRoadmap : null;
  const matchingAssessment = assessmentResult?.targetRole.toLowerCase() === selectedTargetRole?.toLowerCase() ? assessmentResult : null;
  const matchingGap = skillGapReport?.targetRole.toLowerCase() === selectedTargetRole?.toLowerCase() ? skillGapReport : null;
  const tasks = useMemo(() => roadmap?.phases.flatMap((phase) => phase.tasks) ?? [], [roadmap]);
  const completed = tasks.filter((task) => task.completed);
  const completedHours = completed.reduce((sum, task) => sum + task.estimatedHours, 0);
  const totalHours = tasks.reduce((sum, task) => sum + task.estimatedHours, 0);
  const completionPercent = tasks.length ? Math.round((completed.length / tasks.length) * 100) : 0;
  const completedPhases = roadmap?.phases.filter((phase) => phase.tasks.length > 0 && phase.tasks.every((task) => task.completed)).length ?? 0;
  const phaseCount = roadmap?.phases.length ?? 0;
  const baselineReadiness = matchingGap?.readinessScore ?? matchingAssessment?.overallScore ?? 0;
  const careerReadiness = Math.min(100, Math.round((baselineReadiness + completionPercent) / 2));
  const projectsInProgress = projectRecommendations.filter((project) => project.status === "In Progress").length;
  const projectsCompleted = projectRecommendations.filter((project) => project.status === "Completed").length;

  const phaseChartData = useMemo(() => (roadmap?.phases ?? []).map((phase, index) => ({
    phase: `Phase ${index + 1}`,
    completion: phase.tasks.length ? Math.round((phase.tasks.filter((task) => task.completed).length / phase.tasks.length) * 100) : 0,
  })), [roadmap]);

  const skillProgress = useMemo(() => {
    const bySkill = new Map<string, { skill: string; completed: number; total: number }>();
    for (const phase of roadmap?.phases ?? []) {
      for (const skill of phase.skillsTargeted) {
        const key = skill.trim().toLowerCase();
        if (!key) continue;
        const item = bySkill.get(key) ?? { skill, completed: 0, total: 0 };
        item.total += phase.tasks.length;
        item.completed += phase.tasks.filter((task) => task.completed).length;
        bySkill.set(key, item);
      }
    }
    return [...bySkill.values()].map((item) => ({
      ...item,
      percent: item.total ? Math.round((item.completed / item.total) * 100) : 0,
      acquired: profile.currentSkills.some((skill) => skill.toLowerCase() === item.skill.toLowerCase()),
    }));
  }, [roadmap, profile.currentSkills]);

  const activity = useMemo(() => [...progress.activityLog].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 10), [progress.activityLog]);
  const phaseMilestoneDone = phaseCount > 0 && completedPhases > 0;

  const checklist: { label: string; href: string; done: boolean; icon: typeof UserRound }[] = [
    { label: "Profile created", href: "/", done: Boolean(profile.name.trim()), icon: UserRound },
    { label: "Target role selected", href: "/careers", done: Boolean(selectedTargetRole), icon: Target },
    { label: "Skill assessment taken", href: "/assessment", done: Boolean(matchingAssessment), icon: ListChecks },
    { label: "Skill gap analysed", href: "/skill-gap", done: Boolean(matchingGap), icon: BarChart3 },
    { label: "Roadmap generated", href: "/roadmap", done: Boolean(roadmap), icon: BookOpenCheck },
    { label: "First milestone completed", href: "/roadmap", done: phaseMilestoneDone, icon: Flag },
  ];

  return <ProfileRequired><div className="mx-auto max-w-6xl">
    <div className="flex flex-wrap items-end justify-between gap-5"><div><div className="flex items-center gap-2 text-xs font-semibold text-accent"><Activity size={15} /> PROGRESS TRACKER</div><h1 className="mt-3 text-3xl font-semibold tracking-tight text-primary sm:text-[34px]">Your journey, at a glance</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">See what you’ve finished, where you’re growing, and what to do next.</p></div>{selectedTargetRole && <div className="rounded-xl border border-subtle bg-surface px-3.5 py-2.5 text-right shadow-sm"><div className="text-[9px] font-semibold uppercase tracking-wider text-muted">Target role</div><div className="mt-0.5 max-w-[220px] truncate text-xs font-semibold text-primary">{selectedTargetRole}</div></div>}</div>

    <section className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><MetricCard title="Career readiness" value={`${careerReadiness}%`} detail={matchingGap ? `${baselineReadiness}% baseline · ${completionPercent}% roadmap` : matchingAssessment ? `${baselineReadiness}% assessment baseline` : "Complete an assessment to set a baseline"} icon={<Target size={17} />} tone="indigo" /><MetricCard title="Tasks completed" value={`${completed.length} / ${tasks.length}`} detail={tasks.length ? `${completionPercent}% of your roadmap` : "Generate a roadmap to begin"} icon={<CheckCircle2 size={17} />} tone="emerald" /><MetricCard title="Learning hours logged" value={`${completedHours}`} detail={`of ${totalHours} planned hours`} icon={<Clock3 size={17} />} tone="amber" /><MetricCard title="Milestones reached" value={`${completedPhases} / ${phaseCount}`} detail={phaseCount ? "Completed roadmap phases" : "No phases yet"} icon={<Flag size={17} />} tone="slate" /></section>

    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-subtle bg-surface px-4 py-3 shadow-sm"><div className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent"><BriefcaseBusiness size={15} /></span><div className="text-xs font-semibold text-secondary">Portfolio projects <span className="mx-1.5 text-muted">·</span><span className="text-accent">{projectsInProgress} in progress</span><span className="mx-1.5 text-muted">·</span><span className="text-success">{projectsCompleted} completed</span></div></div><Link href="/projects" className="text-[10px] font-semibold text-accent hover:text-accent-hover">Review projects <ArrowRight size={12} className="ml-1 inline" /></Link></div>

    <section className="mt-5 grid gap-5 lg:grid-cols-[0.92fr_1.08fr]">
      <div className="rounded-2xl bento-card p-5 shadow-sm sm:p-6"><div><h2 className="text-sm font-semibold">Your journey checklist</h2><p className="mt-1 text-xs text-muted">A simple guide through each step of your career plan.</p></div><div className="mt-5 space-y-2">{checklist.map((item) => { const Icon = item.icon; return <div key={item.label} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${item.done ? "bg-success-soft/60" : "bg-subtle"}`}><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.done ? "bg-success-soft text-success" : "bg-surface text-muted"}`}>{item.done ? <Check size={15} /> : <Icon size={15} />}</span><span className={`min-w-0 flex-1 text-xs font-medium ${item.done ? "text-secondary" : "text-secondary"}`}>{item.label}</span>{item.done ? <span className="text-[9px] font-semibold text-success">Done</span> : <Link href={item.href} className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-accent hover:text-accent-hover">Continue <ArrowRight size={11} /></Link>}</div>; })}</div></div>

      <div className="rounded-2xl bento-card p-5 shadow-sm sm:p-6"><div className="flex items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">Recent activity</h2><p className="mt-1 text-xs text-muted">A record of the steps you’ve taken.</p></div><span className="rounded-lg bg-subtle px-2.5 py-1.5 text-[10px] font-semibold text-muted">{progress.activityLog.length} logged</span></div>{activity.length ? <div className="mt-4 space-y-1">{activity.map((item) => <ActivityRow key={item.id} item={item} />)}</div> : <div className="mt-5 rounded-xl border border-dashed border-subtle px-4 py-7 text-center"><div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent"><Activity size={16} /></div><p className="mt-3 text-xs font-medium text-secondary">Your progress starts with one step</p><p className="mt-1 text-[10px] leading-5 text-muted">Complete an assessment or roadmap task and it will show up here.</p></div>}</div>
    </section>

    {roadmap ? <>
      <section className="mt-5 rounded-2xl bento-card p-5 shadow-sm sm:p-6"><div><h2 className="text-sm font-semibold">Phase completion</h2><p className="mt-1 text-xs text-muted">Task completion across your learning timeline.</p></div><div className="mt-4 h-[230px] w-full" role="img" aria-label="Horizontal bar chart showing completion percentage for each roadmap phase"><ResponsiveContainer width="100%" height="100%"><BarChart data={phaseChartData} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 0 }}><CartesianGrid stroke={chartPalette.grid} horizontal={false} /><XAxis type="number" domain={[0, 100]} tickFormatter={(value: number) => `${value}%`} tick={{ fill: chartPalette.tick, fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis type="category" dataKey="phase" width={72} tick={{ fill: chartPalette.tick, fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip formatter={(value) => [`${value}%`, "Complete"]} contentStyle={{ backgroundColor: chartPalette.tooltipBg, borderColor: chartPalette.tooltipBorder, color: chartPalette.tooltipText, borderRadius: 12, fontSize: 11 }} labelStyle={{ color: chartPalette.tooltipText }} cursor={{ fill: chartPalette.grid }} /><Bar dataKey="completion" name="Completion" fill={chartPalette.roadmap} radius={[0, 5, 5, 0]} barSize={24} /></BarChart></ResponsiveContainer></div></section>

      <section className="mt-5 rounded-2xl bento-card p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-sm font-semibold">Skill growth tracker</h2><p className="mt-1 text-xs text-muted">Progress reflects completed tasks in phases that target each skill.</p></div><Link href="/roadmap" className="text-[10px] font-semibold text-accent hover:text-accent-hover">Open roadmap <ArrowRight size={12} className="ml-1 inline" /></Link></div><div className="mt-5 grid gap-x-8 gap-y-4 md:grid-cols-2">{skillProgress.map((skill) => <div key={skill.skill}><div className="flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-2"><span className="truncate text-xs font-semibold text-primary">{skill.skill}</span>{skill.acquired && <span className="shrink-0 rounded-full bg-success-soft px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-success">In your skills</span>}</div><span className="shrink-0 text-[10px] font-semibold text-muted">{skill.percent}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-hover"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${skill.percent}%` }} /></div><div className="mt-1 text-[9px] text-muted">{skill.completed} of {skill.total} relevant tasks complete</div></div>)}</div></section>
    </> : <section className="mt-5 rounded-2xl border border-dashed border-accent-border bg-accent-soft/40 p-6 sm:p-8"><div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface text-accent shadow-sm"><GraduationCap size={20} /></span><div className="flex-1"><h2 className="text-base font-semibold text-primary">Your roadmap is the next step</h2><p className="mt-1 max-w-2xl text-xs leading-5 text-muted">{matchingGap ? `Your ${matchingGap.readinessScore}% skill readiness baseline is saved. Add a roadmap to start tracking tasks and learning hours.` : matchingAssessment ? `Your ${matchingAssessment.overallScore}% assessment baseline is ready. Generate a roadmap to see your learning progress here.` : "Your profile and journey checklist are ready. Choose a target role and generate a roadmap to start tracking progress."}</p></div><Link href={selectedTargetRole ? "/roadmap" : "/careers"} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-secondary-fg hover:bg-accent-hover">{selectedTargetRole ? "Generate your roadmap" : "Choose a target role"} <ArrowRight size={14} /></Link></div></section>}
  </div></ProfileRequired>;
}

function MetricCard({ title, value, detail, icon, tone }: { title: string; value: string; detail: string; icon: React.ReactNode; tone: "indigo" | "emerald" | "amber" | "slate" }) {
  const tones = { indigo: "bg-accent-soft text-accent", emerald: "bg-success-soft text-success", amber: "bg-warning-soft text-warning", slate: "bg-hover text-secondary" };
  return <article className="rounded-2xl bento-card p-4 shadow-sm"><div className="flex items-center justify-between gap-2"><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</span><span className="text-[9px] font-medium uppercase tracking-wider text-muted">Live</span></div><div className="mt-4 text-[11px] font-medium text-muted">{title}</div><div className="mt-1 text-2xl font-semibold tracking-tight text-primary">{value}</div><div className="mt-1 truncate text-[9px] text-muted">{detail}</div></article>;
}

function ActivityRow({ item }: { item: ActivityLogItem }) {
  const categoryStyle: Record<ActivityLogItem["category"], string> = {
    Assessment: "bg-hover text-secondary",
    Roadmap: "bg-hover text-secondary",
    Milestone: "bg-success-soft text-success",
    Skill: "bg-hover text-secondary",
  };
  return <div className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-subtle"><span className={`shrink-0 rounded-md px-2 py-1 text-[8px] font-bold uppercase tracking-wider ${categoryStyle[item.category]}`}>{item.category}</span><span className="min-w-0 flex-1 truncate text-[11px] font-medium text-secondary">{item.label}</span><time dateTime={item.timestamp} className="shrink-0 text-[9px] text-muted">{new Date(item.timestamp).toLocaleDateString()}</time></div>;
}
