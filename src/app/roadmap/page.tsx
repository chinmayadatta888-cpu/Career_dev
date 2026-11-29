"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, Check, CheckCircle2, Circle, Clock3, ExternalLink, LoaderCircle, RefreshCw, Sparkles, Target, TriangleAlert } from "lucide-react";
import { ProfileRequired } from "@/components/ProfileRequired";
import { ScrollReveal } from "@/components/ScrollReveal";
import { useCareerContext } from "@/context/CareerContext";
import { useToast } from "@/context/ToastContext";
import type { LearningRoadmap, RoadmapTask } from "@/types/career";

type ResourceFilter = "all" | "free" | "paid";

const typeStyles: Record<RoadmapTask["type"], string> = {
  Learn: "border border-slate-200/70 bg-slate-100 text-slate-700",
  Practice: "border border-slate-200/70 bg-slate-100 text-slate-700",
  Build: "border border-slate-200/70 bg-slate-100 text-slate-700",
  Review: "border border-slate-200/70 bg-slate-100 text-slate-700",
};

const resourceFilters: { id: ResourceFilter; label: string }[] = [
  { id: "all", label: "All Resources" },
  { id: "free", label: "Free Only" },
  { id: "paid", label: "Paid Only" },
];

function ResourceLink({ title, platform, note, searchUrl, paid, priceHint }: {
  title: string;
  platform: string;
  note: string;
  searchUrl: string;
  paid: boolean;
  priceHint?: string;
}) {
  let href = `https://www.google.com/search?q=${encodeURIComponent(`${platform} ${title}`)}`;
  try {
    const parsed = new URL(searchUrl);
    if (parsed.protocol === "https:") href = parsed.toString();
  } catch { /* Keep the safe platform search fallback. */ }

  return <a href={href} target="_blank" rel="noreferrer" className="group flex min-w-0 items-start gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
    <span className={`mt-0.5 rounded-md px-1.5 py-1 text-[8px] font-bold uppercase tracking-wider ${paid ? "bg-slate-100 text-slate-700" : "bg-emerald-50 text-emerald-800"}`}>{paid ? "Paid" : "Free"}</span>
    <span className="min-w-0 flex-1">
      <span className="block text-[10px] font-semibold leading-4 text-slate-800 group-hover:text-slate-950">{title}</span>
      <span className="mt-0.5 block text-[9px] font-medium text-slate-500">{platform}{paid && priceHint ? <span className="text-amber-700"> · {priceHint}</span> : null}</span>
      <span className="mt-1 block text-[9px] leading-4 text-slate-400">{note}</span>
    </span>
    <ExternalLink size={12} className="mt-1 shrink-0 text-slate-400 transition group-hover:text-indigo-600" />
  </a>;
}

function TaskResources({ task, filter }: { task: RoadmapTask; filter: ResourceFilter }) {
  const free = task.resources?.free ?? [];
  const paid = task.resources?.paid ?? [];
  const visibleFree = filter !== "paid" ? free : [];
  const visiblePaid = filter !== "free" ? paid : [];
  const hasResourceArrays = visibleFree.length + visiblePaid.length > 0;

  if (!hasResourceArrays && task.suggestedResource && filter !== "paid") {
    const href = `https://www.google.com/search?q=${encodeURIComponent(task.suggestedResource)}`;
    return <div className="mt-3 border-t border-slate-100 pt-3"><a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500 underline decoration-slate-300 underline-offset-2 hover:text-indigo-700"><ExternalLink size={11} />Suggested resource: {task.suggestedResource}</a></div>;
  }
  if (!hasResourceArrays) return null;

  return <div className={`mt-3 grid gap-2.5 border-t border-slate-100 pt-3 ${visibleFree.length && visiblePaid.length ? "sm:grid-cols-2" : "grid-cols-1"}`}>
    {visibleFree.length > 0 && <div className="min-w-0 space-y-1.5">
      {visibleFree.map((resource, index) => <ResourceLink key={`${resource.platform}-${resource.title}-${index}`} {...resource} paid={false} />)}
    </div>}
    {visiblePaid.length > 0 && <div className="min-w-0 space-y-1.5">
      {visiblePaid.map((resource, index) => <ResourceLink key={`${resource.platform}-${resource.title}-${index}`} {...resource} paid priceHint={resource.priceHint} />)}
    </div>}
  </div>;
}

export default function RoadmapPage() {
  const {
    profile,
    hydrated,
    updateProfile,
    selectedTargetRole,
    setSelectedTargetRole,
    careerRecommendations,
    skillGapReport,
    assessmentResult,
    learningRoadmap,
    setLearningRoadmap,
    toggleRoadmapTask,
    markSkillAcquired,
  } = useCareerContext();
  const { showToast } = useToast();
  const [customRole, setCustomRole] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resourceFilter, setResourceFilter] = useState<ResourceFilter>("all");
  const [timelineProgress, setTimelineProgress] = useState(0);
  const roleInitialized = useRef(false);
  const timelineRef = useRef<HTMLDivElement>(null);
  const lastObservedRole = useRef<string | null>(selectedTargetRole);
  const roadmap = learningRoadmap?.targetRole.toLowerCase() === selectedTargetRole?.toLowerCase() ? learningRoadmap : null;

  const generate = useCallback(async () => {
    if (!selectedTargetRole) return;
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          targetRole: selectedTargetRole,
          skillGapReport,
          assessmentResult,
          weeklyHours: profile.weeklyHours,
          targetTimelineWeeks: profile.targetTimelineWeeks,
        }),
      });
      const data = await response.json() as { roadmap?: LearningRoadmap; error?: string };
      if (!response.ok || !data.roadmap) throw new Error(data.error || "We couldn’t create your roadmap.");
      setLearningRoadmap(data.roadmap);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn’t create your roadmap."); }
    finally { setLoading(false); }
  }, [selectedTargetRole, profile, skillGapReport, assessmentResult, setLearningRoadmap]);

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
      if (selectedTargetRole && !roadmap) roleChangeTimeout = window.setTimeout(() => void generate(), 0);
    }
    return () => { if (roleChangeTimeout !== undefined) window.clearTimeout(roleChangeTimeout); };
  }, [hydrated, selectedTargetRole, roadmap, generate]);

  useEffect(() => {
    const element = timelineRef.current;
    if (!element) return;
    let frame = 0;
    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = element.getBoundingClientRect();
        const start = window.scrollY + rect.top - window.innerHeight * 0.68;
        const end = window.scrollY + rect.top + rect.height - window.innerHeight * 0.42;
        const nextProgress = Math.max(0, Math.min(1, (window.scrollY - start) / Math.max(end - start, 1)));
        setTimelineProgress(Math.round(nextProgress * 1000) / 1000);
      });
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [roadmap]);

  const tasks = useMemo(() => roadmap?.phases.flatMap((phase) => phase.tasks) ?? [], [roadmap]);
  const completedTasks = tasks.filter((task) => task.completed);
  const completedHours = completedTasks.reduce((sum, task) => sum + task.estimatedHours, 0);
  const totalHours = tasks.reduce((sum, task) => sum + task.estimatedHours, 0);
  const completion = tasks.length ? Math.round((completedTasks.length / tasks.length) * 100) : 0;
  const currentSkills = new Set(profile.currentSkills.map((skill) => skill.toLowerCase()));

  const onToggleTask = (phaseId: string, task: RoadmapTask) => {
    toggleRoadmapTask(phaseId, task.id);
    if (!task.completed) showToast("Roadmap task completed");
  };

  return <ProfileRequired><div className="mx-auto max-w-6xl">
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600"><BookOpenCheck size={15} /> YOUR LEARNING ROADMAP</div>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-[34px]">A plan that moves with you</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Focused learning, practical work, and clear milestones for your next career step.</p>
      </div>
      {roadmap && <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-semibold text-emerald-800">Saved to your workspace</span>}
    </div>

    {!selectedTargetRole ? <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><Target size={20} /></span>
      <h2 className="mt-4 text-xl font-semibold">Choose a target role to build your plan</h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Your roadmap will use your profile, assessment, and skill-gap analysis when available.</p>
      {careerRecommendations.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{careerRecommendations.map((item) => <button key={item.id} type="button" onClick={() => setSelectedTargetRole(item.title)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-100">{item.title}</button>)}</div>}
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <input value={customRole} onChange={(event) => setCustomRole(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && customRole.trim()) setSelectedTargetRole(customRole.trim()); }} placeholder="e.g. Full-stack Developer" className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50" />
        <button type="button" disabled={!customRole.trim()} onClick={() => setSelectedTargetRole(customRole.trim())} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:bg-slate-300">Use this role <ArrowRight size={14} /></button>
      </div>
    </section> : <>
      <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Your target role</div><div className="mt-1 text-lg font-semibold text-slate-900">{selectedTargetRole}</div></div>
          <button type="button" onClick={() => void generate()} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-65">{loading ? <LoaderCircle size={14} className="animate-spin" /> : roadmap ? <RefreshCw size={14} /> : <Sparkles size={14} />}{roadmap ? "Generate / adapt roadmap" : "Generate roadmap"}</button>
        </div>
        <div className="mt-5 grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <label><span className="flex items-center justify-between text-xs font-semibold text-slate-700">Weekly learning time <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700">{profile.weeklyHours} hrs</span></span><input aria-label="Weekly learning hours" type="range" min={2} max={40} value={profile.weeklyHours} onChange={(event) => updateProfile({ ...profile, weeklyHours: Number(event.target.value) })} className="mt-3 w-full accent-indigo-600" /><span className="flex justify-between text-[10px] text-slate-400"><span>2 hrs</span><span>40 hrs</span></span></label>
          <label><span className="flex items-center justify-between text-xs font-semibold text-slate-700">Target timeline <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700">{profile.targetTimelineWeeks} weeks</span></span><input aria-label="Target timeline in weeks" type="range" min={4} max={24} value={profile.targetTimelineWeeks} onChange={(event) => updateProfile({ ...profile, targetTimelineWeeks: Number(event.target.value) })} className="mt-3 w-full accent-indigo-600" /><span className="flex justify-between text-[10px] text-slate-400"><span>4 weeks</span><span>24 weeks</span></span></label>
        </div>
      </section>

      {error && <div role="alert" className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 sm:flex-row sm:items-center"><div className="flex items-start gap-2.5"><TriangleAlert size={16} className="mt-0.5 shrink-0 text-rose-700" /><div><div className="text-xs font-semibold text-rose-950">Roadmap generation failed</div><p className="mt-1 text-xs leading-5 text-rose-800">{error}</p></div></div><button type="button" onClick={() => void generate()} className="shrink-0 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm">Try again</button></div>}

      {loading && !roadmap && <div role="status" className="mt-6"><p className="mb-3 text-xs font-medium text-slate-500">Planning a roadmap around your hours, timeline, and verified evidence…</p><div className="animate-pulse space-y-4"><div className="h-32 rounded-2xl bg-slate-100" /><div className="h-72 rounded-2xl bg-slate-100" /></div></div>}

      {roadmap && <>
        <section className="mt-6 rounded-2xl bg-slate-900 p-5 text-white shadow-sm sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Roadmap progress</div><div className="mt-2 flex items-baseline gap-2"><span className="tabular-nums text-3xl font-semibold tracking-tight">{completion}%</span><span className="text-xs text-slate-400">complete</span></div></div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-slate-300"><span><strong className="tabular-nums text-white">{completedTasks.length} of {tasks.length}</strong> tasks done</span><span><strong className="tabular-nums text-white">{completedHours} / {totalHours} hrs</strong> completed</span></div>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${completion}%` }} /></div>
          <p className="mt-4 max-w-4xl text-xs leading-6 text-slate-300">{roadmap.overview}</p>
          <div className="mt-3 text-[10px] text-slate-400">{roadmap.targetRole} · {roadmap.weeklyHours} hrs/week · {roadmap.targetTimelineWeeks} weeks · generated {new Date(roadmap.generatedAt).toLocaleDateString()}</div>
        </section>

        <section className="mt-8">
          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div><h2 className="text-lg font-semibold tracking-tight">Your learning timeline</h2><p className="mt-1 text-xs text-slate-500">Four focused phases, with free and paid resources beside every task.</p></div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400"><Circle size={10} /> Not started <CheckCircle2 size={11} className="ml-1 text-emerald-600" /> Complete</div>
              <div className="flex rounded-xl border border-slate-200 bg-white p-1" role="group" aria-label="Filter roadmap resources">
                {resourceFilters.map((item) => <button key={item.id} type="button" aria-pressed={resourceFilter === item.id} onClick={() => setResourceFilter(item.id)} className={`rounded-lg px-2.5 py-1.5 text-[9px] font-semibold transition sm:px-3 ${resourceFilter === item.id ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"}`}>{item.label}</button>)}
              </div>
            </div>
          </div>

          <div ref={timelineRef} className="relative space-y-5" aria-label="Learning plan progress timeline">
            <div aria-hidden="true" className="absolute bottom-5 left-[17px] top-5 w-px bg-slate-200">
              <div className="absolute left-0 top-0 w-px bg-indigo-600 transition-[height] duration-300" style={{ height: `${timelineProgress * 100}%` }} />
            </div>
            {roadmap.phases.map((phase, index) => {
              const phaseDone = phase.tasks.length > 0 && phase.tasks.every((task) => task.completed);
              const phaseSkillsAdded = phase.skillsTargeted.every((skill) => currentSkills.has(skill.toLowerCase()));
              const phaseCompleted = phase.tasks.filter((task) => task.completed).length;
              return <ScrollReveal key={phase.id} className="relative pl-12 sm:pl-16">
                <div role="img" aria-label={phaseDone ? `Phase ${index + 1} complete` : `Phase ${index + 1}`} className={`absolute left-0 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 text-[10px] font-bold tabular-nums shadow-sm transition-colors ${phaseDone ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white text-slate-500"}`}>{phaseDone ? <Check size={16} strokeWidth={3} /> : String(index + 1).padStart(2, "0")}</div>
                <article className={`rounded-2xl border bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-6 ${phaseDone ? "border-emerald-200" : "border-slate-200"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div><div className="flex flex-wrap items-center gap-2"><span className="rounded-lg border border-slate-200/70 bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-700">Phase {String(index + 1).padStart(2, "0")}</span><span className="text-[10px] font-semibold text-indigo-600">{phase.timelineLabel}</span></div><h3 className="mt-3 text-base font-semibold text-slate-900">{phase.learningFocus}</h3></div>
                    <span className="shrink-0 text-[10px] font-medium tabular-nums text-slate-500">{phaseCompleted}/{phase.tasks.length}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">{phase.skillsTargeted.map((skill) => <span key={skill} className="rounded-full border border-slate-200/70 bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-700">{skill}</span>)}</div>
                  <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-3"><div className="text-[9px] font-bold uppercase tracking-[0.13em] text-emerald-700">Milestone</div><p className="mt-1 text-xs leading-5 text-emerald-950">{phase.milestone}</p></div>
                  <div className="mt-4 space-y-3">
                    {phase.tasks.map((task) => <div key={task.id} className={`rounded-xl border p-3.5 transition-colors ${task.completed ? "border-emerald-100 bg-emerald-50/30" : "border-slate-200/80 hover:border-slate-300"}`}>
                      <label className="flex cursor-pointer items-start gap-3">
                        <input type="checkbox" checked={task.completed} onChange={() => onToggleTask(phase.id, task)} className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600" />
                        <span className="min-w-0 flex-1">
                          <span className={`block text-xs font-semibold leading-5 ${task.completed ? "text-slate-500 line-through" : "text-slate-800"}`}>{task.title}</span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-2"><span className={`rounded-md px-1.5 py-1 text-[9px] font-semibold ${typeStyles[task.type]}`}>{task.type}</span><span className="inline-flex items-center gap-1 text-[9px] font-medium text-slate-500"><Clock3 size={10} /> {task.estimatedHours} hrs</span>{task.completedAt && <span className="text-[9px] text-emerald-700">Completed {new Date(task.completedAt).toLocaleDateString()}</span>}</span>
                        </span>
                      </label>
                      <TaskResources task={task} filter={resourceFilter} />
                    </div>)}
                  </div>
                  {phaseDone && <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 sm:flex-row sm:items-center"><div className="flex items-center gap-2 text-xs font-semibold text-emerald-900"><CheckCircle2 size={15} /> Phase milestone reached</div><button type="button" disabled={phaseSkillsAdded} onClick={() => phase.skillsTargeted.forEach(markSkillAcquired)} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[10px] font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-100 disabled:cursor-default disabled:bg-emerald-100 disabled:shadow-none">{phaseSkillsAdded ? <><Check size={12} /> Skills added</> : "Add phase skills to profile"}</button></div>}
                </article>
              </ScrollReveal>;
            })}
          </div>
        </section>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row"><Link href="/progress" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700">Track progress dashboard <ArrowRight size={14} /></Link><Link href="/projects" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100">Discover practical projects <ArrowRight size={14} /></Link></div>
      </>}
    </>}
  </div></ProfileRequired>;
}
