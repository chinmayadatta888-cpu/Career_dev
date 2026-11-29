"use client";

import { useCallback, useEffect, useMemo, useState, type ClipboardEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  Clock3,
  Gavel,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { ProfileRequired } from "@/components/ProfileRequired";
import { useCareerContext } from "@/context/CareerContext";
import { useToast } from "@/context/ToastContext";
import type {
  BrokenCodeChallenge,
  CommitteeVeto,
  DebateTurn,
  HiringCommitteeSession,
  ReviewerRole,
  ReviewerVote,
  VetoChallengeEvaluation,
} from "@/types/career";

const reviewerStyle: Record<ReviewerRole, { badge: string; dot: string; icon: typeof Users; label: string }> = {
  Recruiter: { badge: "border-slate-200 bg-slate-100 text-slate-700", dot: "bg-slate-500", icon: BriefcaseBusiness, label: "Recruiter" },
  "Staff Engineer": { badge: "border-slate-200 bg-slate-100 text-slate-700", dot: "bg-slate-500", icon: Users, label: "Staff Engineer" },
  "Bar Raiser": { badge: "border-rose-200 bg-rose-50 text-rose-800", dot: "bg-rose-600", icon: Gavel, label: "Bar Raiser · Veto Power" },
};

const voteStyle: Record<ReviewerVote["vote"], string> = {
  "Strong No Hire": "border-rose-200 bg-rose-50 text-rose-800",
  "Leaning No": "border-slate-200 bg-slate-100 text-slate-700",
  "Leaning Hire": "border-emerald-200 bg-emerald-50 text-emerald-800",
  Hire: "border-emerald-300 bg-emerald-100 text-emerald-900",
};

function ReviewerBadge({ reviewer }: { reviewer: ReviewerRole }) {
  const config = reviewerStyle[reviewer];
  const Icon = config.icon;
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${config.badge}`}><Icon size={12} />{config.label}</span>;
}

function VotePill({ vote }: { vote: ReviewerVote }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-3"><div className="flex flex-wrap items-center justify-between gap-2"><ReviewerBadge reviewer={vote.reviewer} /><span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${voteStyle[vote.vote]}`}>{vote.vote}</span></div><p className="mt-2 text-[11px] leading-5 text-slate-600">{vote.oneLineReason}</p></div>;
}

function DebateCard({ turn }: { turn: DebateTurn }) {
  const config = reviewerStyle[turn.speaker];
  const Icon = config.icon;
  return <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 sm:p-5">
    <div className="flex items-start gap-3"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${config.badge.split(" ").slice(1, 2).join(" ")}`}><Icon size={16} className={config.dot.replace("bg-", "text-")} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-400">Turn {turn.turn}</span><ReviewerBadge reviewer={turn.speaker} /><span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-slate-500">{turn.stance}</span></div><p className="mt-3 text-sm leading-6 text-slate-700">{turn.message}</p></div></div>
  </article>;
}

export default function HiringCommitteePage() {
  const { showToast } = useToast();
  const {
    profile,
    selectedTargetRole,
    setSelectedTargetRole,
    careerRecommendations,
    assessmentResult,
    skillGapReport,
    projectRecommendations,
    learningRoadmap,
    committeeSession,
    setCommitteeSession,
    applyRoadmapPatches,
    recordVetoChallengeResult,
    githubVerification,
    resumeProjects,
  } = useCareerContext();
  const [customRole, setCustomRole] = useState("");
  const [simulating, setSimulating] = useState(false);
  const [simulationError, setSimulationError] = useState("");
  const [visibleTurns, setVisibleTurns] = useState(0);
  const [activeVeto, setActiveVeto] = useState<CommitteeVeto | null>(null);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [challenge, setChallenge] = useState<BrokenCodeChallenge | null>(null);
  const [challengeLoading, setChallengeLoading] = useState(false);
  const [challengeError, setChallengeError] = useState("");
  const [selectedLines, setSelectedLines] = useState<number[]>([]);
  const [explanation, setExplanation] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [submitting, setSubmitting] = useState(false);
  const [challengeResult, setChallengeResult] = useState<VetoChallengeEvaluation | null>(null);

  const session = committeeSession?.targetRole.toLowerCase() === selectedTargetRole?.toLowerCase() ? committeeSession : null;
  const matchingAssessment = assessmentResult?.targetRole.toLowerCase() === selectedTargetRole?.toLowerCase() ? assessmentResult : null;
  const matchingGap = skillGapReport?.targetRole.toLowerCase() === selectedTargetRole?.toLowerCase() ? skillGapReport : null;
  const matchingProjects = projectRecommendations;
  const visibleDebate = useMemo(() => session?.debate.slice(0, visibleTurns) ?? [], [session, visibleTurns]);

  useEffect(() => {
    if (!session || visibleTurns >= session.debate.length) return;
    const timer = window.setTimeout(() => setVisibleTurns((count) => Math.min(count + 1, session.debate.length)), 500);
    return () => window.clearTimeout(timer);
  }, [session, visibleTurns]);

  useEffect(() => {
    if (!challengeOpen || !challenge || challengeResult || submitting || secondsLeft <= 0) return;
    const timer = window.setInterval(() => setSecondsLeft((remaining) => Math.max(0, remaining - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [challengeOpen, challenge, challengeResult, submitting, secondsLeft]);

  const simulate = useCallback(async () => {
    if (!selectedTargetRole) return;
    setSimulating(true);
    setSimulationError("");
    try {
      const response = await fetch("/api/committee/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          targetRole: selectedTargetRole,
          assessmentResult: matchingAssessment,
          skillGapReport: matchingGap,
          projects: matchingProjects,
          roadmap: learningRoadmap?.targetRole.toLowerCase() === selectedTargetRole.toLowerCase() ? learningRoadmap : null,
          githubVerification,
          resumeProjects,
        }),
      });
      const data = await response.json() as { session?: HiringCommitteeSession; error?: string };
      if (!response.ok || !data.session) throw new Error(data.error || "The hiring committee could not run its pre-mortem.");
      setCommitteeSession(data.session);
      setVisibleTurns(1);
    } catch (error) {
      setSimulationError(error instanceof Error ? error.message : "The hiring committee could not run its pre-mortem.");
    } finally {
      setSimulating(false);
    }
  }, [selectedTargetRole, profile, matchingAssessment, matchingGap, matchingProjects, learningRoadmap, githubVerification, resumeProjects, setCommitteeSession]);

  const loadChallenge = useCallback(async (veto: CommitteeVeto) => {
    if (!selectedTargetRole) return;
    setActiveVeto(veto);
    setChallengeOpen(true);
    setChallenge(null);
    setSelectedLines([]);
    setExplanation("");
    setChallengeResult(null);
    setSecondsLeft(120);
    setChallengeError("");
    setChallengeLoading(true);
    try {
      const response = await fetch("/api/committee/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole: selectedTargetRole, veto }),
      });
      const data = await response.json() as { challenge?: BrokenCodeChallenge; error?: string };
      if (!response.ok || !data.challenge) throw new Error(data.error || "The committee could not create a new challenge.");
      setChallenge(data.challenge);
    } catch (error) {
      setChallengeError(error instanceof Error ? error.message : "The committee could not create a new challenge.");
    } finally {
      setChallengeLoading(false);
    }
  }, [selectedTargetRole]);

  const submitDefense = async () => {
    if (!session || !activeVeto || !challenge || secondsLeft <= 0 || !selectedLines.length || !explanation.trim()) return;
    setSubmitting(true);
    setChallengeError("");
    try {
      const response = await fetch("/api/committee/revote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: session.targetRole,
          veto: activeVeto,
          challenge,
          selectedLines,
          explanation,
          currentVotes: session.votes,
        }),
      });
      const data = await response.json() as VetoChallengeEvaluation & { error?: string };
      if (!response.ok || typeof data.passed !== "boolean") throw new Error(data.error || "The committee could not evaluate your defense.");
      setChallengeResult(data);
      recordVetoChallengeResult(activeVeto.id, data.passed, data.verifiedProof, data.updatedVotes, data.finalVerdict);
      if (data.passed) showToast("Bar Raiser veto overturned");
    } catch (error) {
      setChallengeError(error instanceof Error ? error.message : "The committee could not evaluate your defense.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleLine = (line: number) => setSelectedLines((current) => current.includes(line)
    ? current.filter((item) => item !== line)
    : [...current, line].sort((a, b) => a - b));
  const formattedTimer = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;
  const passedVetoes = session?.vetoes.filter((veto) => veto.status === "Overturned").length ?? 0;
  const activeVerdict = session?.finalVerdict === "VERDICT FLIPPED: HIRE";

  return <ProfileRequired><div className="mx-auto max-w-6xl pb-12">
    <section className="relative overflow-hidden rounded-[28px] border border-slate-200 bg-white px-5 py-7 shadow-sm sm:px-8 sm:py-9">
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-indigo-100/70 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-5"><div className="max-w-3xl"><div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-indigo-700"><Gavel size={13} /> Flagship simulation · {session?.simulatedDateLabel ?? "6 Months Ahead"}</div><h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-[38px]">Closed-Door Hiring Committee Pre-Mortem</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">See how three strangers might have rejected your candidate packet six months from now, then challenge the evidence behind their veto.</p></div><span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-300"><ShieldAlert size={26} /></span></div>
      <div className="relative mt-7 grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7" aria-label="Candidate packet summary">
        <PacketChip label="Target role" value={selectedTargetRole || "Not selected"} />
        <PacketChip label="Skills on file" value={`${profile.currentSkills.length} skills`} />
        <PacketChip label="Assessment" value={matchingAssessment ? `${matchingAssessment.overallScore}% score` : "Not taken"} />
        <PacketChip label="Projects" value={`${projectRecommendations.length} in packet`} />
        <PacketChip label="Resume projects" value={`${resumeProjects.length} imported`} />
        <PacketChip label="GitHub" value={githubVerification ? `${githubVerification.repos.length} scanned repos` : "Not scanned"} />
        <PacketChip label="Roadmap" value={learningRoadmap?.targetRole.toLowerCase() === selectedTargetRole?.toLowerCase() ? "Available" : "Not generated"} />
      </div>
      <div className="relative mt-6 flex flex-wrap items-center gap-3"><button type="button" onClick={() => void simulate()} disabled={!selectedTargetRole || simulating} className="inline-flex h-12 items-center gap-2 rounded-xl bg-slate-950 px-5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-55">{simulating ? <LoaderCircle size={15} className="animate-spin" /> : session ? <RefreshCw size={15} /> : <Sparkles size={15} />}{session ? "Re-run Pre-Mortem" : "Simulate My Rejection (6 Months Ahead)"}</button><span className="text-[10px] text-slate-400">Evidence-based · Role-specific · Challengeable</span></div>
    </section>

    {!selectedTargetRole ? <section className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5"><div className="flex items-start gap-3"><AlertTriangle size={18} className="mt-0.5 text-amber-700" /><div className="min-w-0 flex-1"><h2 className="text-sm font-semibold text-amber-950">Choose a target role to build the candidate packet</h2><p className="mt-1 text-xs leading-5 text-amber-900/80">The committee needs a role to benchmark against. Choose one from your career matches or enter a custom role.</p>{careerRecommendations.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{careerRecommendations.map((item) => <button key={item.id} type="button" onClick={() => setSelectedTargetRole(item.title)} className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-[10px] font-semibold text-amber-950 hover:bg-amber-100">{item.title}</button>)}</div>}<div className="mt-3 flex gap-2"><input value={customRole} onChange={(event) => setCustomRole(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && customRole.trim()) setSelectedTargetRole(customRole.trim()); }} placeholder="e.g. Backend Engineer" className="h-10 min-w-0 max-w-sm flex-1 rounded-lg border border-amber-200 bg-white px-3 text-xs outline-none focus:ring-2 focus:ring-amber-300" /><button type="button" disabled={!customRole.trim()} onClick={() => setSelectedTargetRole(customRole.trim())} className="rounded-lg bg-amber-900 px-3 text-[10px] font-semibold text-white disabled:opacity-40">Use role</button></div></div></div></section> : null}

    {simulationError && <div role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-800">{simulationError}</div>}
    {simulating && <section role="status" className="mt-5 rounded-2xl border border-indigo-100 bg-white p-5"><div className="flex items-center gap-2 text-xs font-semibold text-indigo-800"><LoaderCircle size={14} className="animate-spin" />The Recruiter, Staff Engineer, and Bar Raiser are reviewing your packet…</div><div className="mt-4 grid gap-2 md:grid-cols-3">{["Recruiter scan", "Engineering review", "Bar raiser vote"].map((label) => <div key={label} className="animate-pulse rounded-xl bg-slate-50 p-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{label}</div><div className="mt-2 h-3 w-full rounded bg-slate-200" /><div className="mt-1.5 h-3 w-3/4 rounded bg-slate-100" /></div>)}</div></section>}
    {session && <>
      <section className="mt-7"><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-indigo-700"><Users size={15} /> Closed-Door Deliberation Room</div><h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">What the committee said</h2><p className="mt-1 text-xs text-slate-500">Six turns, staged one at a time. Every remark is based on the candidate packet above.</p></div>{visibleTurns < session.debate.length && <button type="button" onClick={() => setVisibleTurns(session.debate.length)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">Reveal All</button>}</div><div className="space-y-3">{visibleDebate.map((turn) => <DebateCard key={turn.turn} turn={turn} />)}</div>{visibleTurns < session.debate.length && <div className="mt-3 flex items-center gap-2 text-[10px] text-slate-400"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500" />The committee is continuing its debrief…</div>}</section>

      <section className="mt-8 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className={`relative overflow-hidden rounded-2xl border bg-white p-5 shadow-sm sm:p-6 ${activeVerdict ? "border-emerald-200" : "border-rose-200"}`}>
          <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400"><BadgeCheck size={13} /> Rejection Autopsy Receipt</div><h2 className="mt-3 text-lg font-semibold text-slate-950">Decision dossier</h2><p className="mt-1 text-[10px] text-slate-400">{session.targetRole} · {session.simulatedDateLabel}</p></div><div className={`rotate-[-7deg] rounded-md border-[3px] px-3 py-2 text-center text-lg font-black tracking-[0.12em] transition-all duration-500 ${activeVerdict ? "border-emerald-600 text-emerald-700" : "border-rose-600 text-rose-700"}`} style={{ boxShadow: `inset 0 0 0 2px ${activeVerdict ? "#d1fae5" : "#ffe4e6"}` }}>{activeVerdict ? "VERDICT FLIPPED: HIRE" : "NO HIRE"}</div></div>
          <div className={`mt-5 rounded-xl border px-4 py-3 ${activeVerdict ? "border-emerald-100 bg-emerald-50" : "border-rose-100 bg-rose-50"}`}><div className="text-[9px] font-bold uppercase tracking-[0.13em] text-slate-500">Primary kill reason · recorded in the future past tense</div><p className={`mt-1.5 text-sm font-semibold leading-6 ${activeVerdict ? "text-emerald-950" : "text-rose-950"}`}>{activeVerdict ? "The committee's veto was overturned after independent proof changed the decision." : session.primaryKillReason}</p></div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">{session.votes.map((vote) => <VotePill key={vote.reviewer} vote={vote} />)}</div>
          <div className="mt-5"><div className="mb-2 flex items-center justify-between"><h3 className="text-xs font-semibold text-slate-900">Objections / Vetoes</h3><span className="text-[10px] text-slate-400">{passedVetoes}/{session.vetoes.length} overturned</span></div><div className="space-y-2.5">{session.vetoes.map((veto) => <article key={veto.id} className={`rounded-xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${veto.status === "Overturned" ? "border-emerald-200 bg-emerald-50/70" : "border-rose-100 bg-rose-50/45"}`}><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold text-slate-900">{veto.title}</span><span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${veto.severity === "Veto" ? "bg-rose-100 text-rose-800" : "bg-slate-100 text-slate-700"}`}>{veto.severity}</span></div><div className="mt-1.5 flex flex-wrap items-center gap-2"><ReviewerBadge reviewer={veto.raisedBy} /><span className="text-[9px] font-medium text-slate-500">Prove: {veto.skillToProve}</span></div></div>{veto.status === "Overturned" ? <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-2.5 py-1.5 text-[9px] font-bold text-emerald-800"><CheckCircle2 size={12} />Verified &amp; Overturned</span> : <button type="button" onClick={() => void loadChallenge(veto)} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-2 text-[10px] font-bold text-white transition hover:bg-rose-800"><ShieldAlert size={13} />Challenge This Veto</button>}</div><p className="mt-2 text-[11px] leading-5 text-slate-600">{veto.pastTenseReason}</p>{veto.verifiedProof && <p className="mt-2 rounded-lg bg-white px-3 py-2 text-[10px] leading-5 text-emerald-900"><strong>Verified proof:</strong> {veto.verifiedProof}</p>}</article>)}</div></div>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-white p-5 shadow-sm sm:p-6"><div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white"><Sparkles size={18} /></span><div><div className="text-[10px] font-bold uppercase tracking-[0.13em] text-indigo-700">Actionable follow-through</div><h2 className="mt-1 text-lg font-semibold text-slate-950">Auto-Patch My Roadmap</h2><p className="mt-1 text-xs leading-5 text-slate-600">Convert the committee’s objections into specific deliverables in your active learning plan.</p></div></div><div className="mt-5 space-y-2">{session.roadmapPatches.map((patch, index) => <div key={`${patch.phaseIndex}-${patch.newTaskTitle}`} className="rounded-xl border border-slate-200 bg-white p-3"><div className="flex items-start gap-2.5"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[10px] font-bold text-indigo-700">{index + 1}</span><div className="min-w-0 flex-1"><p className="text-xs font-semibold leading-5 text-slate-800">{patch.newTaskTitle}</p><div className="mt-1.5 flex flex-wrap gap-2 text-[9px] font-medium text-slate-500"><span>{patch.taskType}</span><span>·</span><span>{patch.estimatedHours} hrs</span><span>·</span><span>Phase {patch.phaseIndex + 1}</span></div><p className="mt-1 text-[10px] leading-4 text-slate-500">Resource: {patch.suggestedResource}</p>{patch.replaceTaskTitle && <p className="mt-1 text-[9px] text-slate-400">Replaces: {patch.replaceTaskTitle}</p>}</div></div></div>)}</div><div className="mt-4 flex flex-wrap items-center gap-2"><button type="button" onClick={() => { applyRoadmapPatches(session.roadmapPatches); showToast("Roadmap auto-patched"); }} disabled={session.roadmapPatched} className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[11px] font-bold transition ${session.roadmapPatched ? "bg-emerald-100 text-emerald-800" : "bg-indigo-600 text-white hover:bg-indigo-700"}`}>{session.roadmapPatched ? <><Check size={14} />Roadmap Patched ✓</> : <><ShieldCheck size={14} />Auto-Patch My Roadmap</>}</button><Link href="/roadmap" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[10px] font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">Inspect roadmap <ArrowRight size={12} /></Link></div>{session.roadmapPatched && <p className="mt-2 text-[10px] text-emerald-800">Committee tasks are saved in your roadmap and progress activity.</p>}</div>
      </section>
    </>}

    {!session && <section className="mt-6 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-4"><span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">01 · Deliberate</span><p className="mt-2 text-xs leading-5 text-slate-700">A recruiter, staff engineer, and veto-holding bar raiser review your packet independently.</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">02 · Challenge</span><p className="mt-2 text-xs leading-5 text-slate-700">Defend a challenged skill with a two-minute, no-hints debugging exercise.</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">03 · Improve</span><p className="mt-2 text-xs leading-5 text-slate-700">Turn the autopsy into concrete veto-killer tasks in your learning roadmap.</p></div></section>}
  </div>

  {challengeOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-2 backdrop-blur-sm sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) setChallengeOpen(false); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="challenge-heading" className="flex max-h-[96vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#f8fafc] shadow-2xl sm:max-h-[92vh]">
      <header className="flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-rose-800"><ShieldAlert size={11} /> Challenge the Bar Raiser</span><span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-semibold text-slate-600"><LockKeyhole size={10} />AI Hints Disabled — Solo Defense</span></div><h2 id="challenge-heading" className="mt-2 truncate text-base font-semibold text-slate-950">{activeVeto?.title ?? "Broken-Code Defense"}</h2><p className="mt-1 text-[10px] leading-4 text-slate-500">Select the defective line(s), then explain the root cause and fix in two sentences.</p></div><button type="button" aria-label="Close challenge" onClick={() => setChallengeOpen(false)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"><X size={16} /></button></header>
      <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{challenge?.language || "Production incident"}</div><p className="mt-1 text-xs font-semibold text-slate-800">{challenge?.title || (challengeLoading ? "Preparing your incident…" : "Challenge unavailable")}</p></div><div className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 font-mono text-sm font-bold tabular-nums ${secondsLeft <= 30 ? "border-rose-300 bg-rose-50 text-rose-700" : "border-slate-200 bg-white text-slate-900"}`}><Clock3 size={15} />{formattedTimer}</div></div>
        {challenge?.context && <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-950">{challenge.context}</p>}
        {challengeLoading && <div className="flex min-h-48 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs text-slate-500"><LoaderCircle size={16} className="mr-2 animate-spin" />Preparing a fresh broken-code incident…</div>}
        {!challengeLoading && challenge && !challengeResult && <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0b1220] shadow-inner" onCopy={(event: ClipboardEvent<HTMLDivElement>) => event.preventDefault()}><div className="sticky left-0 flex min-w-max items-center gap-2 border-b border-white/10 px-4 py-2 text-[9px] font-semibold uppercase tracking-wider text-slate-400"><span className="h-2 w-2 rounded-full bg-rose-400" /><span className="h-2 w-2 rounded-full bg-amber-400" /><span className="h-2 w-2 rounded-full bg-emerald-400" /><span className="ml-2">Click a line to mark it as suspicious</span></div><div className="min-w-max py-2">{challenge.codeLines.map((line, index) => { const number = index + 1; const selected = selectedLines.includes(number); return <button key={number} type="button" aria-pressed={selected} onClick={() => toggleLine(number)} className={`flex w-full min-w-max items-start gap-4 px-4 py-0.5 text-left font-mono text-[11px] leading-5 transition ${selected ? "bg-amber-300/20 text-amber-100" : "text-slate-200 hover:bg-white/5"}`}><span className={`w-6 shrink-0 select-none text-right ${selected ? "font-bold text-amber-300" : "text-slate-500"}`}>{number}</span><span className="whitespace-pre">{line || " "}</span>{selected && <span className="ml-3 rounded bg-amber-300/20 px-1.5 py-0.5 text-[8px] font-bold uppercase text-amber-200">Selected</span>}</button>; })}</div></div>}

        {!challengeLoading && challenge && !challengeResult && <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4"><label htmlFor="defense-explanation" className="block text-xs font-semibold text-slate-900">Explain the root cause and fix in 2 sentences</label><textarea id="defense-explanation" value={explanation} onChange={(event) => setExplanation(event.target.value)} maxLength={1500} rows={3} disabled={secondsLeft <= 0} placeholder="What failed, why did it fail, and what change prevents it?" className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-xs leading-5 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50 disabled:bg-slate-50" /><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="text-[10px] text-slate-400">{selectedLines.length} line{selectedLines.length === 1 ? "" : "s"} selected · No external help</span><button type="button" onClick={() => void submitDefense()} disabled={submitting || secondsLeft <= 0 || !selectedLines.length || !explanation.trim()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-950 px-4 text-[10px] font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45">{submitting ? <LoaderCircle size={13} className="animate-spin" /> : <Gavel size={13} />}Submit Defense &amp; Trigger Re-Vote</button></div>{secondsLeft <= 0 && <p className="mt-2 text-[10px] font-semibold text-rose-700">Time expired. Generate a new bug to try another defense.</p>}</div>}

        {challengeResult && <div className="space-y-3">{challengeResult.passed ? <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5"><div className="flex items-center gap-2 text-emerald-800"><CheckCircle2 size={20} /><h3 className="text-lg font-black tracking-tight">Verdict Flipped: Hire</h3></div><p className="mt-2 text-xs leading-5 text-emerald-950">Your independent defense overturned the Bar Raiser’s veto. The committee updated its votes.</p></div> : <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4"><div className="flex items-center gap-2 text-rose-800"><AlertTriangle size={16} /><h3 className="text-sm font-bold">Veto held · {challengeResult.score}/100</h3></div><p className="mt-2 text-xs leading-5 text-rose-950">{challengeResult.feedback}</p></div>}
          <div className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Committee feedback</h3><p className="mt-1.5 text-xs leading-5 text-slate-700">{challengeResult.feedback}</p></div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4"><h3 className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Canonical fix comparison</h3><p className="mt-1.5 text-xs leading-5 text-indigo-950">{challengeResult.canonicalFixSummary}</p></div>
          <blockquote className="rounded-xl border-l-4 border-slate-400 bg-white px-4 py-3 text-xs italic leading-5 text-slate-700">“{challengeResult.committeeReaction}”</blockquote>
          <div className="flex flex-wrap gap-2">{challengeResult.passed ? <button type="button" onClick={() => setChallengeOpen(false)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-[10px] font-bold text-white hover:bg-emerald-800"><Check size={13} />Return to updated Autopsy Receipt</button> : <button type="button" onClick={() => activeVeto && void loadChallenge(activeVeto)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-[10px] font-bold text-white hover:bg-indigo-700"><RefreshCw size={13} />Try New Bug</button>}</div>
        </div>}
        {challengeError && <div role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[11px] leading-5 text-rose-800">{challengeError}</div>}
      </div>
      {!challengeResult && <footer className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 text-[9px] text-slate-400 sm:px-6"><span className="inline-flex items-center gap-1.5"><LockKeyhole size={11} />Solo defense · No hints enabled</span><span>Target: {activeVeto?.skillToProve || "role skill"}</span></footer>}
    </section>
  </div>}
  </ProfileRequired>;
}

function PacketChip({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5"><div className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">{label}</div><div className="mt-1 truncate text-[11px] font-semibold text-slate-800">{value}</div></div>;
}
