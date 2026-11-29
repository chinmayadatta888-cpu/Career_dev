"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Activity, ArrowRight, BarChart3, BookOpenCheck, BriefcaseBusiness, Check, CheckCircle2, Clock3, Flag, GraduationCap, ListChecks, Target, UserRound } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ProfileRequired } from "@/components/ProfileRequired";
import { useCareerContext } from "@/context/CareerContext";
import type { ActivityLogItem } from "@/types/career";

export default function ProgressPage() {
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
    <div className="flex flex-wrap items-end justify-between gap-5"><div><div className="flex items-center gap-2 text-xs font-semibold text-indigo-600"><Activity size={15} /> PROGRESS TRACKER</div><h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-[34px]">Your journey, at a glance</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">See what you’ve finished, where you’re growing, and what to do next.</p></div>{selectedTargetRole && <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-right shadow-sm"><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">Target role</div><div className="mt-0.5 max-w-[220px] truncate text-xs font-semibold text-slate-800">{selectedTargetRole}</div></div>}</div>

    <section className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><MetricCard title="Career readiness" value={`${careerReadiness}%`} detail={matchingGap ? `${baselineReadiness}% baseline · ${completionPercent}% roadmap` : matchingAssessment ? `${baselineReadiness}% assessment baseline` : "Complete an assessment to set a baseline"} icon={<Target size={17} />} tone="indigo" /><MetricCard title="Tasks completed" value={`${completed.length} / ${tasks.length}`} detail={tasks.length ? `${completionPercent}% of your roadmap` : "Generate a roadmap to begin"} icon={<CheckCircle2 size={17} />} tone="emerald" /><MetricCard title="Learning hours logged" value={`${completedHours}`} detail={`of ${totalHours} planned hours`} icon={<Clock3 size={17} />} tone="amber" /><MetricCard title="Milestones reached" value={`${completedPhases} / ${phaseCount}`} detail={phaseCount ? "Completed roadmap phases" : "No phases yet"} icon={<Flag size={17} />} tone="slate" /></section>

    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"><div className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700"><BriefcaseBusiness size={15} /></span><div className="text-xs font-semibold text-slate-700">Portfolio projects <span className="mx-1.5 text-slate-300">·</span><span className="text-indigo-700">{projectsInProgress} in progress</span><span className="mx-1.5 text-slate-300">·</span><span className="text-emerald-700">{projectsCompleted} completed</span></div></div><Link href="/projects" className="text-[10px] font-semibold text-indigo-700 hover:text-indigo-900">Review projects <ArrowRight size={12} className="ml-1 inline" /></Link></div>

    <section className="mt-5 grid gap-5 lg:grid-cols-[0.92fr_1.08fr]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div><h2 className="text-sm font-semibold">Your journey checklist</h2><p className="mt-1 text-xs text-slate-400">A simple guide through each step of your career plan.</p></div><div className="mt-5 space-y-2">{checklist.map((item) => { const Icon = item.icon; return <div key={item.label} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${item.done ? "bg-emerald-50/60" : "bg-slate-50"}`}><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.done ? "bg-emerald-100 text-emerald-700" : "bg-white text-slate-400"}`}>{item.done ? <Check size={15} /> : <Icon size={15} />}</span><span className={`min-w-0 flex-1 text-xs font-medium ${item.done ? "text-slate-700" : "text-slate-600"}`}>{item.label}</span>{item.done ? <span className="text-[9px] font-semibold text-emerald-700">Done</span> : <Link href={item.href} className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-indigo-700 hover:text-indigo-900">Continue <ArrowRight size={11} /></Link>}</div>; })}</div></div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">Recent activity</h2><p className="mt-1 text-xs text-slate-400">A record of the steps you’ve taken.</p></div><span className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] font-semibold text-slate-500">{progress.activityLog.length} logged</span></div>{activity.length ? <div className="mt-4 space-y-1">{activity.map((item) => <ActivityRow key={item.id} item={item} />)}</div> : <div className="mt-5 rounded-xl border border-dashed border-slate-200 px-4 py-7 text-center"><div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Activity size={16} /></div><p className="mt-3 text-xs font-medium text-slate-700">Your progress starts with one step</p><p className="mt-1 text-[10px] leading-5 text-slate-400">Complete an assessment or roadmap task and it will show up here.</p></div>}</div>
    </section>

    {roadmap ? <>
      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div><h2 className="text-sm font-semibold">Phase completion</h2><p className="mt-1 text-xs text-slate-400">Task completion across your learning timeline.</p></div><div className="mt-4 h-[230px] w-full" role="img" aria-label="Horizontal bar chart showing completion percentage for each roadmap phase"><ResponsiveContainer width="100%" height="100%"><BarChart data={phaseChartData} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 0 }}><CartesianGrid stroke="#f1f5f9" horizontal={false} /><XAxis type="number" domain={[0, 100]} tickFormatter={(value: number) => `${value}%`} tick={{ fill: "#94a3b8", fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis type="category" dataKey="phase" width={72} tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip formatter={(value) => [`${value}%`, "Complete"]} cursor={{ fill: "#f8fafc" }} /><Bar dataKey="completion" name="Completion" fill="#4f46e5" radius={[0, 5, 5, 0]} barSize={24} /></BarChart></ResponsiveContainer></div></section>

      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-sm font-semibold">Skill growth tracker</h2><p className="mt-1 text-xs text-slate-400">Progress reflects completed tasks in phases that target each skill.</p></div><Link href="/roadmap" className="text-[10px] font-semibold text-indigo-700 hover:text-indigo-900">Open roadmap <ArrowRight size={12} className="ml-1 inline" /></Link></div><div className="mt-5 grid gap-x-8 gap-y-4 md:grid-cols-2">{skillProgress.map((skill) => <div key={skill.skill}><div className="flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-2"><span className="truncate text-xs font-semibold text-slate-800">{skill.skill}</span>{skill.acquired && <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-emerald-700">In your skills</span>}</div><span className="shrink-0 text-[10px] font-semibold text-slate-500">{skill.percent}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${skill.percent}%` }} /></div><div className="mt-1 text-[9px] text-slate-400">{skill.completed} of {skill.total} relevant tasks complete</div></div>)}</div></section>
    </> : <section className="mt-5 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 p-6 sm:p-8"><div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-700 shadow-sm"><GraduationCap size={20} /></span><div className="flex-1"><h2 className="text-base font-semibold text-slate-900">Your roadmap is the next step</h2><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">{matchingGap ? `Your ${matchingGap.readinessScore}% skill readiness baseline is saved. Add a roadmap to start tracking tasks and learning hours.` : matchingAssessment ? `Your ${matchingAssessment.overallScore}% assessment baseline is ready. Generate a roadmap to see your learning progress here.` : "Your profile and journey checklist are ready. Choose a target role and generate a roadmap to start tracking progress."}</p></div><Link href={selectedTargetRole ? "/roadmap" : "/careers"} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700">{selectedTargetRole ? "Generate your roadmap" : "Choose a target role"} <ArrowRight size={14} /></Link></div></section>}
  </div></ProfileRequired>;
}

function MetricCard({ title, value, detail, icon, tone }: { title: string; value: string; detail: string; icon: React.ReactNode; tone: "indigo" | "emerald" | "amber" | "slate" }) {
  const tones = { indigo: "bg-indigo-50 text-indigo-700", emerald: "bg-emerald-50 text-emerald-700", amber: "bg-amber-50 text-amber-700", slate: "bg-slate-100 text-slate-600" };
  return <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between gap-2"><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</span><span className="text-[9px] font-medium uppercase tracking-wider text-slate-400">Live</span></div><div className="mt-4 text-[11px] font-medium text-slate-500">{title}</div><div className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">{value}</div><div className="mt-1 truncate text-[9px] text-slate-400">{detail}</div></article>;
}

function ActivityRow({ item }: { item: ActivityLogItem }) {
  const categoryStyle: Record<ActivityLogItem["category"], string> = {
    Assessment: "bg-slate-100 text-slate-700",
    Roadmap: "bg-slate-100 text-slate-700",
    Milestone: "bg-emerald-50 text-emerald-700",
    Skill: "bg-slate-100 text-slate-700",
  };
  return <div className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-slate-50"><span className={`shrink-0 rounded-md px-2 py-1 text-[8px] font-bold uppercase tracking-wider ${categoryStyle[item.category]}`}>{item.category}</span><span className="min-w-0 flex-1 truncate text-[11px] font-medium text-slate-700">{item.label}</span><time dateTime={item.timestamp} className="shrink-0 text-[9px] text-slate-400">{new Date(item.timestamp).toLocaleDateString()}</time></div>;
}
