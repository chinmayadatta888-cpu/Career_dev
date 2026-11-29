"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Check, Clock3, Code2, Copy, LoaderCircle, RefreshCw, Sparkles, Target, TriangleAlert } from "lucide-react";
import { ProfileRequired } from "@/components/ProfileRequired";
import { useCareerContext } from "@/context/CareerContext";
import { useToast } from "@/context/ToastContext";
import type { ProjectRecommendation } from "@/types/career";

const difficultyFilters = ["All", "Beginner", "Intermediate", "Advanced"] as const;
type DifficultyFilter = (typeof difficultyFilters)[number];
const statuses: ProjectRecommendation["status"][] = ["Not Started", "In Progress", "Completed"];

const difficultyStyle: Record<ProjectRecommendation["difficulty"], string> = {
  Beginner: "border border-subtle/70 bg-hover text-secondary",
  Intermediate: "border border-subtle/70 bg-hover text-secondary",
  Advanced: "border border-subtle/70 bg-hover text-secondary",
};

export default function ProjectsPage() {
  const { showToast } = useToast();
  const { profile, hydrated, selectedTargetRole, setSelectedTargetRole, careerRecommendations, skillGapReport, projectRecommendations, setProjectRecommendations, updateProjectStatus, githubVerification, resumeProjects } = useCareerContext();
  const [customRole, setCustomRole] = useState("");
  const [filter, setFilter] = useState<DifficultyFilter>("All");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedProjectId, setCopiedProjectId] = useState("");
  const roleInitialized = useRef(false);
  const lastObservedRole = useRef<string | null>(selectedTargetRole);
  const hasProjects = projectRecommendations.length > 0;

  const generate = useCallback(async () => {
    if (!selectedTargetRole) return;
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, targetRole: selectedTargetRole, skillGapReport, githubVerification, resumeProjects }),
      });
      const data = await response.json() as { projects?: ProjectRecommendation[]; error?: string };
      if (!response.ok || !data.projects) throw new Error(data.error || "We couldn’t create project recommendations.");
      setProjectRecommendations(data.projects);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn’t create project recommendations."); }
    finally { setLoading(false); }
  }, [selectedTargetRole, profile, skillGapReport, githubVerification, resumeProjects, setProjectRecommendations]);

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
      if (selectedTargetRole && !hasProjects) roleChangeTimeout = window.setTimeout(() => void generate(), 0);
    }
    return () => { if (roleChangeTimeout !== undefined) window.clearTimeout(roleChangeTimeout); };
  }, [hydrated, selectedTargetRole, hasProjects, generate]);

  const visibleProjects = useMemo(() => projectRecommendations.filter((project) => filter === "All" || project.difficulty === filter), [projectRecommendations, filter]);

  const copyResumeBullet = async (project: ProjectRecommendation) => {
    try {
      await navigator.clipboard.writeText(project.resumeBullet);
      setCopiedProjectId(project.id);
      window.setTimeout(() => setCopiedProjectId(""), 1800);
      showToast("Resume bullet copied");
    } catch {
      setError("Clipboard access is unavailable. Select the resume bullet and copy it manually.");
    }
  };

  return <ProfileRequired><div className="mx-auto max-w-6xl">
    <div className="flex flex-wrap items-end justify-between gap-5"><div><div className="flex items-center gap-2 text-xs font-semibold text-accent"><BriefcaseBusiness size={15} /> PRACTICAL PROJECTS</div><h1 className="mt-3 text-3xl font-semibold tracking-tight text-primary sm:text-[34px]">Build proof of what you can do</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Portfolio projects shaped around your target role and the skills you’re growing.</p></div>{selectedTargetRole && <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-3 py-1.5 text-[10px] font-semibold text-accent"><Target size={12} /> {selectedTargetRole}</span>}</div>

    {!selectedTargetRole ? <section className="mt-8 rounded-2xl bento-card p-6 shadow-sm sm:p-8"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent"><Target size={20} /></span><h2 className="mt-4 text-xl font-semibold">Choose a target role first</h2><p className="mt-2 max-w-xl text-sm leading-6 text-muted">We’ll suggest projects that demonstrate skills needed for the role you’re working toward.</p>{careerRecommendations.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{careerRecommendations.map((item) => <button key={item.id} type="button" onClick={() => setSelectedTargetRole(item.title)} className="btn-primary rounded-lg border border-subtle px-3 py-2 text-xs font-medium text-secondary hover:border-accent-border hover:bg-accent-soft hover:text-accent">{item.title}</button>)}</div>}<div className="mt-5 flex flex-col gap-2 sm:flex-row"><input value={customRole} onChange={(event) => setCustomRole(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && customRole.trim()) setSelectedTargetRole(customRole.trim()); }} placeholder="e.g. Data Analyst" className="h-11 min-w-0 flex-1 rounded-xl border border-subtle px-3.5 text-sm outline-none placeholder:text-muted focus:border-accent-border focus:ring-4 focus:ring-accent-soft" /><button type="button" disabled={!customRole.trim()} onClick={() => setSelectedTargetRole(customRole.trim())} className="btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-secondary-fg hover:bg-accent-hover disabled:bg-muted">Use this role <ArrowRight size={14} /></button></div></section> : <>
      <div className="mt-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter projects by difficulty">{difficultyFilters.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${filter === item ? "bg-secondary-fill text-secondary-fg" : "border border-subtle bg-surface text-muted hover:text-primary"}`}>{item}</button>)}</div><button type="button" onClick={() => void generate()} disabled={loading} className="btn-primary inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-3.5 text-xs font-semibold text-secondary-fg shadow-sm transition hover:bg-accent-hover disabled:cursor-wait disabled:opacity-70">{loading ? <LoaderCircle size={14} className="animate-spin" /> : <RefreshCw size={14} />}{projectRecommendations.length ? "Regenerate projects" : "Generate project ideas"}</button></div>

      {error && <div role="alert" className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-warning-border bg-warning-soft px-4 py-3 sm:flex-row sm:items-center"><div className="flex items-start gap-2.5"><TriangleAlert size={16} className="mt-0.5 shrink-0 text-warning" /><p className="text-xs leading-5 text-warning">{error}</p></div><button type="button" onClick={() => void generate()} className="shrink-0 rounded-lg bg-surface px-3 py-2 text-xs font-semibold text-warning shadow-sm">Try again</button></div>}
      {loading && !projectRecommendations.length && <div role="status" className="mt-6"><p className="mb-3 text-xs font-medium text-muted">Building ideas from your skills, resume, and repository evidence…</p><div className="grid animate-pulse gap-4 xl:grid-cols-2">{[1,2,3,4].map((key) => <div key={key} className="h-[360px] rounded-2xl bg-hover" />)}</div></div>}
      {!loading && !projectRecommendations.length && !error && <div className="mt-6 rounded-2xl border border-dashed border-strong bg-surface px-6 py-14 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Sparkles size={21} /></span><h2 className="mt-4 text-base font-semibold">Create something worth showing</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">Generate practical project plans matched to {selectedTargetRole} and your current skill gaps.</p><button type="button" onClick={() => void generate()} className="btn-primary mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-secondary-fg hover:bg-accent-hover"><Sparkles size={14} /> Generate projects</button></div>}

      {!loading && projectRecommendations.length > 0 && <>
        <div className="mb-3 mt-6 flex items-center justify-between"><span className="text-xs font-semibold text-primary">{visibleProjects.length} project ideas</span><span className="text-[10px] text-muted">Selected for {selectedTargetRole}</span></div>
        {visibleProjects.length ? <div className="grid gap-4 xl:grid-cols-2">{visibleProjects.map((project) => <article key={project.id} className="bento-card flex flex-col rounded-2xl p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-6"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider ${difficultyStyle[project.difficulty]}`}>{project.difficulty}</span><span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted"><Clock3 size={12} /> ~{project.estimatedHours} hrs</span></div><h2 className="mt-3 text-base font-semibold leading-6 text-primary">{project.title}</h2></div><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Code2 size={18} /></span></div><p className="mt-2 text-xs leading-5 text-secondary">{project.summary}</p><div className="mt-4"><div className="text-[9px] font-bold uppercase tracking-[0.13em] text-muted">Skills this project applies</div><div className="mt-2 flex flex-wrap gap-1.5">{project.skillsApplied.map((skill) => <span key={skill} className="rounded-full bg-hover px-2.5 py-1 text-[10px] font-medium text-secondary">{skill}</span>)}</div></div><div className="mt-4"><div className="text-[9px] font-bold uppercase tracking-[0.13em] text-muted">Skill gaps addressed</div><div className="mt-2 flex flex-wrap gap-1.5">{project.gapsAddressed.map((gap) => <span key={gap} className="rounded-full border border-subtle/70 bg-hover px-2.5 py-1 text-[10px] font-medium text-secondary">{gap}</span>)}</div></div><div className="mt-4 flex items-center justify-between gap-3 border-t border-subtle pt-4"><label className="text-[10px] font-semibold text-muted">Project status<select value={project.status} onChange={(event) => updateProjectStatus(project.id, event.target.value as ProjectRecommendation["status"])} className="ml-2 rounded-lg border border-subtle bg-surface px-2.5 py-2 text-[10px] font-semibold text-secondary outline-none focus:border-accent-border">{statuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></label><span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${project.status === "Completed" ? "bg-success-soft text-success" : project.status === "In Progress" ? "bg-accent-soft text-accent" : "bg-hover text-muted"}`}>{project.status}</span></div><details className="group mt-3 rounded-xl border border-subtle"><summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-3 text-xs font-semibold text-secondary"><span>Build blueprint</span><span className="text-[10px] font-medium text-muted group-open:hidden">Show steps</span><span className="hidden text-[10px] font-medium text-muted group-open:inline">Hide steps</span></summary><div className="space-y-4 border-t border-subtle p-3.5"><div><div className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted">Architecture steps</div><ol className="mt-2 space-y-2">{project.architectureSteps.map((step, index) => <li key={`${index}-${step}`} className="flex gap-2.5 text-[11px] leading-5 text-secondary"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[9px] font-bold text-accent">{index + 1}</span>{step}</li>)}</ol></div><div><div className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted">Deliverables</div><div className="mt-2 flex flex-wrap gap-1.5">{project.deliverables.map((deliverable) => <span key={deliverable} className="rounded-lg border border-subtle px-2 py-1 text-[10px] text-secondary">{deliverable}</span>)}</div></div><div className="rounded-xl border border-subtle bg-subtle p-3.5"><div className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted">Resume bullet preview</div><p className="mt-1.5 text-xs leading-5 text-secondary">{project.resumeBullet}</p><button type="button" onClick={() => void copyResumeBullet(project)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-2 text-[10px] font-semibold text-secondary shadow-sm hover:bg-hover">{copiedProjectId === project.id ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy bullet</>}</button></div></div></details></article>)}</div> : <div className="rounded-2xl bento-card p-8 text-center text-xs text-muted">No projects match this difficulty filter.</div>}
        <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-accent-border bg-accent-soft/60 p-5 sm:flex-row sm:items-center"><div><h2 className="text-sm font-semibold text-primary">Ready to talk about the work?</h2><p className="mt-1 text-xs text-muted">Practise interview questions and get tailored application guidance.</p></div><Link href="/prep" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-secondary-fg hover:bg-accent-hover">Prepare for interviews & opportunities <ArrowRight size={14} /></Link></div>
      </>}
    </>}
  </div></ProfileRequired>;
}
