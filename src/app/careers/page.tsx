"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ChevronRight, CircleHelp, Compass, LoaderCircle, Search, Sparkles, Target, TrendingUp, Zap } from "lucide-react";
import { useCareerContext } from "@/context/CareerContext";
import { ProfileRequired } from "@/components/ProfileRequired";
import type { CareerPathRecommendation } from "@/types/career";

const samplePaths: CareerPathRecommendation[] = [
  { id: "ai-engineer", title: "AI / Machine Learning Engineer", matchScore: 94, summary: "Build intelligent systems that learn from data and solve real-world problems.", whyItFits: "Your interest in artificial intelligence and your Python foundation give you a natural place to begin. A steady 10 hours a week is enough to build the math and coding fundamentals step by step.", requiredSkills: ["Python", "Statistics", "Machine Learning", "Data Structures"], suggestedNextStep: "Get comfortable with Python data libraries, then train your first small model.", starterAction: "Spend 30 minutes exploring a dataset with pandas.", salaryRangeIndia: "₹6–12 LPA", demandLevel: "Very High" },
  { id: "data-analyst", title: "Data Analyst", matchScore: 88, summary: "Turn raw information into clear findings that help teams make better decisions.", whyItFits: "Your problem-solving interest and basic mathematics are a strong starting point. Data analytics lets you build confidence with practical projects before choosing a deeper specialization.", requiredSkills: ["SQL", "Excel", "Python", "Data Visualization"], suggestedNextStep: "Learn core SQL queries and use them to answer questions from an open dataset.", starterAction: "Find one chart you like and write down what makes it easy to understand.", salaryRangeIndia: "₹4–9 LPA", demandLevel: "High" },
  { id: "software-developer", title: "Software Developer", matchScore: 82, summary: "Design and build the applications people and businesses rely on every day.", whyItFits: "Your Python experience and interest in solving problems translate well to software engineering. The fundamentals you build here also transfer to AI, data, and product roles later.", requiredSkills: ["Python", "Data Structures", "Git", "Problem Solving"], suggestedNextStep: "Practice core data structures and publish one small Python project on GitHub.", starterAction: "Write a command-line program that solves a small daily annoyance.", salaryRangeIndia: "₹5–11 LPA", demandLevel: "High" },
  { id: "full-stack", title: "Full-stack Developer", matchScore: 76, summary: "Create complete web experiences, from the interface people see to the systems behind it.", whyItFits: "If you enjoy seeing an idea become something people can use, full-stack work is a practical route to explore. Your beginner-level foundation makes a small web project a good first milestone.", requiredSkills: ["HTML/CSS", "JavaScript", "React", "Databases"], suggestedNextStep: "Build a responsive personal portfolio page and host it online.", starterAction: "Sketch a one-page website for a club, idea, or project you care about.", salaryRangeIndia: "₹5–10 LPA", demandLevel: "Growing" },
];

export default function CareersPage() {
  const { profile, careerRecommendations, setCareerRecommendations, selectedTargetRole, setSelectedTargetRole } = useCareerContext();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showSamples, setShowSamples] = useState(false);
  const recommendations = useMemo(() => careerRecommendations.length ? careerRecommendations : showSamples ? samplePaths : [], [careerRecommendations, showSamples]);
  const visiblePaths = useMemo(() => recommendations.filter((path) => `${path.title} ${path.summary} ${path.requiredSkills.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase())), [recommendations, query]);

  const generate = async () => {
    setLoading(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/careers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) });
      const data = await response.json() as { recommendations?: CareerPathRecommendation[]; error?: string };
      if (!response.ok || !data.recommendations) throw new Error(data.error || "We couldn’t generate paths right now.");
      setCareerRecommendations(data.recommendations);
      setShowSamples(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t generate paths right now.");
    } finally { setLoading(false); }
  };

  const useSamples = () => { setShowSamples(true); setError(""); setNotice("You’re viewing sample paths. Add a Gemini API key to generate recommendations for your profile."); };
  const skills = new Set(profile.currentSkills.map((skill) => skill.toLowerCase()));

  return <ProfileRequired><div className="mx-auto max-w-6xl">
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div><div className="flex items-center gap-2 text-xs font-semibold text-accent"><Compass size={15} /> CAREER DISCOVERY</div><h1 className="mt-3 text-3xl font-semibold tracking-tight text-primary sm:text-[34px]">Find a direction that fits</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Explore technology roles shaped around your strengths, interests, and time.</p></div>
      <button type="button" onClick={generate} disabled={loading} className="btn-primary inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-secondary-fg shadow-sm  transition hover:bg-accent-hover disabled:cursor-wait disabled:opacity-70">{loading ? <LoaderCircle size={15} className="animate-spin" /> : <Sparkles size={15} />}{careerRecommendations.length || showSamples ? "Regenerate paths" : "Generate personalised paths"}<ArrowUpRight size={14} /></button>
    </div>

    <div className="mt-7 grid gap-4 sm:grid-cols-3">
      <div className="rounded-2xl bento-card p-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent"><Target size={17} /></span><div><div className="text-[11px] font-medium text-muted">Your starting point</div><div className="mt-0.5 text-xs font-semibold text-primary">{profile.experienceLevel} · {profile.education}</div></div></div></div>
      <div className="rounded-2xl bento-card p-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-success-soft text-success"><TrendingUp size={17} /></span><div><div className="text-[11px] font-medium text-muted">Your pace</div><div className="mt-0.5 text-xs font-semibold text-primary">{profile.weeklyHours} hours / week · {profile.targetTimelineWeeks} weeks</div></div></div></div>
      <div className="rounded-2xl bento-card p-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning-soft text-warning"><Zap size={17} /></span><div><div className="text-[11px] font-medium text-muted">Your interests</div><div className="mt-0.5 truncate text-xs font-semibold text-primary">{profile.interests.length ? profile.interests.join(" · ") : "Add interests to your profile"}</div></div></div></div>
    </div>

    <div className="mt-7 flex flex-col gap-3 sm:flex-row">
      <label className="relative min-w-0 flex-1"><Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search roles or skills, e.g. data analyst, Python…" className="h-11 w-full rounded-xl border border-subtle bg-surface pl-10 pr-4 text-xs outline-none shadow-sm placeholder:text-muted focus:border-accent-border focus:ring-4 focus:ring-accent-soft" /></label>
      {!careerRecommendations.length && !showSamples && <button type="button" onClick={useSamples} className="btn-secondary inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-subtle bg-surface px-3.5 text-xs font-semibold text-secondary shadow-sm transition hover:bg-subtle"><CircleHelp size={15} /> View sample paths</button>}
    </div>

    {error && <div role="alert" className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-warning-border bg-warning-soft px-4 py-3 sm:flex-row sm:items-center"><div><div className="text-xs font-semibold text-warning">We couldn’t generate personalised paths</div><p className="mt-1 text-xs leading-5 text-warning">{error}</p></div><button type="button" onClick={useSamples} className="shrink-0 rounded-lg bg-surface px-3 py-2 text-xs font-semibold text-warning shadow-sm">Explore sample paths</button></div>}
    {notice && <div className="mt-4 rounded-xl border border-accent-border bg-accent-soft px-4 py-3 text-xs leading-5 text-accent-hover">{notice}</div>}

    {loading && <div role="status" className="mt-7"><p className="mb-3 text-xs font-medium text-muted">Generating career paths from your profile and imported evidence…</p><div className="grid gap-4 xl:grid-cols-2">{[1,2,3,4].map((item) => <div key={item} className="h-[310px] animate-pulse rounded-2xl bento-card p-5"><div className="h-4 w-24 rounded bg-hover" /><div className="mt-5 h-6 w-2/3 rounded bg-hover" /><div className="mt-3 h-3 w-full rounded bg-hover" /><div className="mt-2 h-3 w-4/5 rounded bg-hover" /><div className="mt-7 h-14 rounded bg-subtle" /><div className="mt-6 flex gap-2"><div className="h-6 w-16 rounded-full bg-hover" /><div className="h-6 w-20 rounded-full bg-hover" /></div></div>)}</div></div>}

    {!loading && recommendations.length === 0 && !error && <div className="mt-7 rounded-2xl border border-dashed border-strong bg-surface px-6 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Sparkles size={21} /></div><h2 className="mt-4 text-base font-semibold">Your next direction starts here</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">Generate four career paths based on your profile, or browse sample ideas while you explore.</p><div className="mt-5 flex flex-wrap justify-center gap-2"><button type="button" onClick={generate} className="btn-primary inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-secondary-fg hover:bg-accent-hover"><Sparkles size={14} /> Generate my paths</button><button type="button" onClick={useSamples} className="rounded-xl border border-subtle px-4 py-2.5 text-xs font-semibold text-secondary hover:bg-subtle">Browse sample paths</button></div></div>}

    {!loading && recommendations.length > 0 && <>
      <div className="mb-3 mt-7 flex items-center justify-between"><div className="text-xs font-semibold text-primary">{visiblePaths.length} paths to explore</div><div className="text-[10px] text-muted">Sorted by your profile match</div></div>
      {visiblePaths.length === 0 ? <div className="rounded-2xl bento-card px-5 py-9 text-center"><p className="text-sm font-medium text-secondary">No suggested role matches “{query}”</p><p className="mt-1 text-xs text-muted">You can still explore it as your custom target role.</p><button type="button" onClick={() => setSelectedTargetRole(query.trim())} className="btn-primary mt-4 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-secondary-fg">Set “{query.trim()}” as target <ArrowRight size={14} /></button></div> : <div className="grid gap-4 xl:grid-cols-2">{visiblePaths.map((path) => {
        const selected = selectedTargetRole?.toLowerCase() === path.title.toLowerCase();
        return <article key={path.id} className={`bento-card flex flex-col rounded-2xl border bg-surface p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-6 ${selected ? "border-accent-border ring-2 ring-accent-soft" : "border-subtle"}`}>
          <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Compass size={18} /></span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="text-[15px] font-semibold leading-5 text-primary">{path.title}</h2>{selected && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-accent">Your target</span>}</div><p className="mt-1.5 text-xs leading-5 text-muted">{path.summary}</p></div></div><div className="shrink-0 rounded-xl bg-hover px-2.5 py-2 text-center"><div className="text-sm font-bold leading-none text-primary">{path.matchScore}%</div><div className="mt-1 text-[8px] font-bold uppercase tracking-wider text-muted">match</div></div></div>
          <div className="mt-4 flex flex-wrap gap-2"><span className="inline-flex items-center gap-1.5 rounded-lg bg-subtle px-2.5 py-1.5 text-[10px] font-semibold text-secondary"><TrendingUp size={12} className="text-success" /> {path.demandLevel} demand</span><span className="rounded-lg bg-subtle px-2.5 py-1.5 text-[10px] font-semibold text-secondary">India · {path.salaryRangeIndia}</span></div>
          <div className="mt-5 rounded-xl bg-subtle/80 p-3.5"><div className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Why this fits you</div><p className="mt-1.5 text-xs leading-5 text-secondary">{path.whyItFits}</p></div>
          <div className="mt-4"><div className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Skills to grow</div><div className="mt-2 flex flex-wrap gap-1.5">{path.requiredSkills.map((skill) => { const have = skills.has(skill.toLowerCase()); return <span key={skill} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium ${have ? "bg-success-soft text-success" : "border border-subtle/70 bg-hover text-secondary"}`}><span className={`h-1.5 w-1.5 rounded-full ${have ? "bg-success" : "bg-muted"}`} />{skill}</span>; })}</div></div>
          <div className="mt-4 grid gap-3 border-t border-subtle pt-4 sm:grid-cols-2"><div><div className="text-[10px] font-semibold text-muted">NEXT STEP</div><p className="mt-1 text-[11px] leading-5 text-secondary">{path.suggestedNextStep}</p></div><div><div className="text-[10px] font-semibold text-muted">TRY THIS FIRST</div><p className="mt-1 text-[11px] leading-5 text-secondary">{path.starterAction}</p></div></div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-4"><button type="button" onClick={() => setSelectedTargetRole(path.title)} className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2.5 text-[11px] font-semibold transition ${selected ? "bg-accent-soft text-accent" : "bg-secondary-fill text-secondary-fg hover:bg-accent-hover"}`}>{selected ? <><Check size={13} /> Target selected</> : <>Set as target role <ChevronRight size={14} /></>}</button>{selected && <Link href="/assessment" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-accent hover:text-accent-hover">Proceed to skill assessment <ArrowRight size={13} /></Link>}</div>
        </article>;
      })}</div>}
      <div className="mt-5 flex items-center gap-2 text-[10px] text-muted"><span className="h-2 w-2 rounded-full bg-success" />Skills you already listed <span className="ml-2 h-2 w-2 rounded-full bg-muted" />Skills you can build</div>
    </>}
  </div></ProfileRequired>;
}
