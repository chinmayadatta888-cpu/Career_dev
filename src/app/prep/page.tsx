"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, CheckCircle2, Circle, ClipboardCheck, Copy, LoaderCircle, MessageSquareText, RefreshCw, Sparkles, Target, TriangleAlert } from "lucide-react";
import { ProfileRequired } from "@/components/ProfileRequired";
import { useCareerContext } from "@/context/CareerContext";
import { useToast } from "@/context/ToastContext";
import type { AnswerEvaluation, InterviewQuestion, PrepPackage } from "@/types/career";

type PrepTab = "practice" | "topics" | "readiness";
const tabs: { id: PrepTab; label: string }[] = [
  { id: "practice", label: "AI interview practice" },
  { id: "topics", label: "Core revision topics" },
  { id: "readiness", label: "Resume & application readiness" },
];

const categoryStyle: Record<InterviewQuestion["category"], string> = {
  Technical: "border border-subtle/70 bg-hover text-secondary",
  Scenario: "border border-subtle/70 bg-hover text-secondary",
  Behavioural: "border border-subtle/70 bg-hover text-secondary",
};

export default function PrepPage() {
  const { showToast } = useToast();
  const {
    profile,
    hydrated,
    selectedTargetRole,
    setSelectedTargetRole,
    careerRecommendations,
    skillGapReport,
    projectRecommendations,
    prepPackage,
    setPrepPackage,
    answerEvaluations,
    setAnswerEvaluation,
    prepAnswers,
    setPrepAnswer,
    togglePrepChecklistItem,
  } = useCareerContext();
  const [customRole, setCustomRole] = useState("");
  const [activeTab, setActiveTab] = useState<PrepTab>("practice");
  const [selectedQuestionId, setSelectedQuestionId] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [showGuidance, setShowGuidance] = useState(false);
  const [copiedAnswer, setCopiedAnswer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const roleInitialized = useRef(false);
  const lastObservedRole = useRef<string | null>(selectedTargetRole);
  const activePackage = prepPackage?.targetRole.toLowerCase() === selectedTargetRole?.toLowerCase() ? prepPackage : null;

  const generate = useCallback(async () => {
    if (!selectedTargetRole) return;
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, targetRole: selectedTargetRole, skillGapReport, projects: projectRecommendations }),
      });
      const data = await response.json() as { prepPackage?: PrepPackage; error?: string };
      if (!response.ok || !data.prepPackage) throw new Error(data.error || "We couldn’t prepare your interview workspace.");
      setPrepPackage(data.prepPackage);
      setSelectedQuestionId("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn’t prepare your interview workspace."); }
    finally { setLoading(false); }
  }, [selectedTargetRole, profile, skillGapReport, projectRecommendations, setPrepPackage]);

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
      if (selectedTargetRole && !activePackage) roleChangeTimeout = window.setTimeout(() => void generate(), 0);
    }
    return () => { if (roleChangeTimeout !== undefined) window.clearTimeout(roleChangeTimeout); };
  }, [hydrated, selectedTargetRole, activePackage, generate]);

  const selectedQuestion = useMemo(() => activePackage?.questions.find((question) => question.id === selectedQuestionId) ?? activePackage?.questions[0] ?? null, [activePackage, selectedQuestionId]);
  const answer = selectedQuestion ? prepAnswers[selectedQuestion.id] ?? "" : "";

  const evaluateAnswer = async () => {
    if (!selectedQuestion || !answer.trim() || !selectedTargetRole) return;
    setEvaluating(true); setError("");
    try {
      const response = await fetch("/api/prep/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole: selectedTargetRole, question: selectedQuestion.question, whatInterviewersLookFor: selectedQuestion.whatInterviewersLookFor, userAnswer: answer }),
      });
      const data = await response.json() as { evaluation?: AnswerEvaluation; error?: string };
      if (!response.ok || !data.evaluation) throw new Error(data.error || "We couldn’t evaluate that answer.");
      setAnswerEvaluation(selectedQuestion.id, data.evaluation);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn’t evaluate that answer."); }
    finally { setEvaluating(false); }
  };

  const copyRefinedAnswer = async (refinedAnswer: string) => {
    try {
      await navigator.clipboard.writeText(refinedAnswer);
      setCopiedAnswer(true);
      window.setTimeout(() => setCopiedAnswer(false), 1600);
      showToast("Refined answer copied");
    } catch { setError("Clipboard access is unavailable. Select the refined answer and copy it manually."); }
  };

  const checklist = activePackage?.readinessChecklist ?? [];
  const checkedCount = checklist.filter((item) => item.checked).length;
  const checklistPercent = checklist.length ? Math.round((checkedCount / checklist.length) * 100) : 0;

  return <ProfileRequired><div className="mx-auto max-w-6xl">
    <div className="flex flex-wrap items-end justify-between gap-5"><div><div className="flex items-center gap-2 text-xs font-semibold text-accent"><MessageSquareText size={15} /> OPPORTUNITY PREP</div><h1 className="mt-3 text-3xl font-semibold tracking-tight text-primary sm:text-[34px]">Show up ready for what’s next</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Practise role-specific interviews and turn your experience into a confident application.</p></div><div className="flex flex-wrap items-center gap-2">{selectedTargetRole && <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-3 py-1.5 text-[10px] font-semibold text-accent"><Target size={12} />{selectedTargetRole}</span>}{activePackage && <button type="button" onClick={() => void generate()} disabled={loading} className="btn-secondary inline-flex h-9 items-center gap-1.5 rounded-lg border border-subtle bg-surface px-3 text-[10px] font-semibold text-secondary hover:border-accent-border hover:text-accent disabled:opacity-60">{loading ? <LoaderCircle size={13} className="animate-spin" /> : <RefreshCw size={13} />} Regenerate prep</button>}</div></div>

    {!selectedTargetRole ? <section className="mt-8 rounded-2xl bento-card p-6 shadow-sm sm:p-8"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent"><Target size={20} /></span><h2 className="mt-4 text-xl font-semibold">Choose a target role to get started</h2><p className="mt-2 max-w-xl text-sm leading-6 text-muted">We’ll prepare interview questions, focused study topics, and application advice for your chosen role.</p>{careerRecommendations.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{careerRecommendations.map((item) => <button key={item.id} type="button" onClick={() => setSelectedTargetRole(item.title)} className="btn-primary rounded-lg border border-subtle px-3 py-2 text-xs font-medium text-secondary hover:border-accent-border hover:bg-accent-soft hover:text-accent">{item.title}</button>)}</div>}<div className="mt-5 flex flex-col gap-2 sm:flex-row"><input value={customRole} onChange={(event) => setCustomRole(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && customRole.trim()) setSelectedTargetRole(customRole.trim()); }} placeholder="e.g. Software Developer" className="h-11 min-w-0 flex-1 rounded-xl border border-subtle px-3.5 text-sm outline-none placeholder:text-muted focus:border-accent-border focus:ring-4 focus:ring-accent-soft" /><button type="button" disabled={!customRole.trim()} onClick={() => setSelectedTargetRole(customRole.trim())} className="btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-secondary-fg hover:bg-accent-hover disabled:bg-muted">Use this role <ArrowRight size={14} /></button></div></section> : <>
      {error && <div role="alert" className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-warning-border bg-warning-soft px-4 py-3 sm:flex-row sm:items-center"><div className="flex items-start gap-2.5"><TriangleAlert size={16} className="mt-0.5 shrink-0 text-warning" /><p className="text-xs leading-5 text-warning">{error}</p></div>{!activePackage && <button type="button" onClick={() => void generate()} className="shrink-0 rounded-lg bg-surface px-3 py-2 text-xs font-semibold text-warning shadow-sm">Try again</button>}</div>}
      {!activePackage && loading && <div role="status" className="mt-7"><p className="mb-3 text-xs font-medium text-muted">Generating role-specific interview prep from your profile and projects…</p><div className="animate-pulse space-y-4"><div className="h-12 rounded-xl bg-hover" /><div className="h-96 rounded-2xl bg-hover" /></div></div>}
      {!activePackage && !loading && !error && <div className="mt-7 rounded-2xl border border-dashed border-strong bg-surface px-6 py-12 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Sparkles size={20} /></div><h2 className="mt-4 text-base font-semibold">Build confidence one answer at a time</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">Prepare six tailored interview prompts, targeted revision topics, and a practical application checklist.</p><button type="button" onClick={() => void generate()} className="btn-primary mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-secondary-fg hover:bg-accent-hover"><Sparkles size={14} /> Prepare my workspace</button></div>}

      {activePackage && <>
        <div className="mt-7 flex flex-col gap-2 rounded-xl border border-subtle bg-surface p-1.5 sm:flex-row" role="tablist" aria-label="Opportunity preparation sections">{tabs.map((tab) => <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} className={`flex-1 rounded-lg px-3 py-2.5 text-[11px] font-semibold transition ${activeTab === tab.id ? "bg-accent text-secondary-fg shadow-sm" : "text-muted hover:bg-subtle hover:text-primary"}`}>{tab.label}</button>)}</div>

        {activeTab === "practice" && <section className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(230px,0.75fr)_minmax(0,1.4fr)]"><aside className="rounded-2xl bento-card p-4 shadow-sm"><div className="mb-3 flex items-center justify-between"><div><h2 className="text-xs font-semibold">Practice questions</h2><p className="mt-1 text-[10px] text-muted">Pick one to practise</p></div><span className="rounded-lg bg-subtle px-2 py-1 text-[9px] font-semibold text-muted">{activePackage.questions.length}</span></div><div className="space-y-1.5">{activePackage.questions.map((question, index) => <button key={question.id} type="button" aria-pressed={selectedQuestion?.id === question.id} onClick={() => { setSelectedQuestionId(question.id); setShowGuidance(false); }} className={`w-full rounded-xl border p-3 text-left transition ${selectedQuestion?.id === question.id ? "border-accent-border bg-accent-soft/70" : "border-transparent hover:bg-subtle"}`}><div className="flex items-center justify-between gap-2"><span className="text-[9px] font-bold uppercase tracking-wider text-muted">Question {index + 1}</span>{answerEvaluations[question.id] && <CheckCircle2 size={13} className="text-success" />}</div><p className="mt-1.5 line-clamp-2 text-[11px] font-medium leading-5 text-secondary">{question.question}</p><div className="mt-2 flex flex-wrap gap-1.5"><span className={`rounded-md px-1.5 py-1 text-[8px] font-semibold ${categoryStyle[question.category]}`}>{question.category}</span><span className="rounded-md bg-hover px-1.5 py-1 text-[8px] font-medium text-muted">{question.difficulty}</span></div></button>)}</div></aside>

        {selectedQuestion && <div className="rounded-2xl bento-card p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-md px-2 py-1 text-[9px] font-semibold ${categoryStyle[selectedQuestion.category]}`}>{selectedQuestion.category}</span><span className="rounded-md bg-hover px-2 py-1 text-[9px] font-medium text-muted">{selectedQuestion.difficulty}</span></div><h2 className="mt-4 text-base font-semibold leading-6 text-primary">{selectedQuestion.question}</h2><label className="mt-5 block"><span className="text-[10px] font-semibold uppercase tracking-wider text-muted">Your answer</span><textarea value={answer} onChange={(event) => setPrepAnswer(selectedQuestion.id, event.target.value)} rows={7} maxLength={6000} placeholder="Structure your response, share how you would approach it, and use an example when you can…" className="mt-2 w-full resize-y rounded-xl border border-subtle px-3.5 py-3 text-xs leading-6 outline-none placeholder:text-muted focus:border-accent-border focus:ring-4 focus:ring-accent-soft" /><span className="mt-1 block text-right text-[9px] text-muted">{answer.length}/6000</span></label><div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" disabled={!answer.trim() || evaluating} onClick={() => void evaluateAnswer()} className="btn-primary inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-secondary-fg hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-muted">{evaluating ? <LoaderCircle size={14} className="animate-spin" /> : <Sparkles size={14} />}{evaluating ? "Reviewing your answer…" : "Evaluate with AI"}</button><button type="button" aria-expanded={showGuidance} onClick={() => setShowGuidance((shown) => !shown)} className="rounded-lg border border-subtle px-3 py-2.5 text-[10px] font-semibold text-secondary hover:bg-subtle">{showGuidance ? "Hide answer guidance" : "Show answer guidance"}</button></div>
          {showGuidance && <div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-warning-soft/70 p-3.5"><div className="text-[9px] font-bold uppercase tracking-wider text-warning">What interviewers look for</div><p className="mt-2 text-xs leading-5 text-warning">{selectedQuestion.whatInterviewersLookFor}</p></div><div className="rounded-xl bg-subtle p-3.5"><div className="text-[9px] font-bold uppercase tracking-wider text-muted">Sample strong answer</div><p className="mt-2 text-xs leading-5 text-secondary">{selectedQuestion.sampleStrongAnswer}</p></div></div>}
          {answerEvaluations[selectedQuestion.id] && <AnswerFeedback evaluation={answerEvaluations[selectedQuestion.id]} onCopy={() => void copyRefinedAnswer(answerEvaluations[selectedQuestion.id].refinedAnswer)} copied={copiedAnswer} />}
        </div>}
      </section>}

        {activeTab === "topics" && <section className="mt-5"><div className="mb-4"><h2 className="text-sm font-semibold">Five topics to focus on</h2><p className="mt-1 text-xs text-muted">Prioritised around your role and current skill gaps.</p></div><div className="grid gap-3 md:grid-cols-2">{activePackage.studyTopics.map((item) => <article key={item.topic} className="rounded-2xl bento-card p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><BookOpen size={16} /></span><div><h2 className="text-sm font-semibold text-primary">{item.topic}</h2><p className="mt-2 text-xs leading-5 text-secondary">{item.focus}</p></div></div><span className={`shrink-0 rounded-full px-2 py-1 text-[8px] font-bold uppercase tracking-wider ${item.priority === "High" ? "bg-danger-soft text-danger" : "bg-hover text-secondary"}`}>{item.priority} priority</span></div></article>)}</div></section>}

        {activeTab === "readiness" && <section className="mt-5 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]"><div className="rounded-2xl bento-card p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold">Resume & application tips</h2><p className="mt-1 text-xs text-muted">Small edits can make your work easier to evaluate.</p></div><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-success-soft text-success"><ClipboardCheck size={16} /></span></div><div className="mt-5 space-y-3">{activePackage.resumeTips.map((tip, index) => <div key={`${index}-${tip}`} className="flex gap-3 rounded-xl bg-subtle p-3.5"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-surface text-[9px] font-bold text-accent">{index + 1}</span><p className="text-xs leading-5 text-secondary">{tip}</p></div>)}</div></div><div className="rounded-2xl bento-card p-5 shadow-sm sm:p-6"><div className="flex items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">Readiness checklist</h2><p className="mt-1 text-xs text-muted">Your prep is {checklistPercent}% complete.</p></div><span className="text-lg font-semibold text-success">{checkedCount}/{checklist.length}</span></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-hover"><div className="h-full rounded-full bg-success transition-all" style={{ width: `${checklistPercent}%` }} /></div><div className="mt-5 space-y-2">{activePackage.readinessChecklist.map((item) => <label key={item.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 transition ${item.checked ? "border-success-border bg-success-soft/60" : "border-subtle hover:bg-subtle"}`}><input type="checkbox" checked={item.checked} onChange={() => togglePrepChecklistItem(item.id)} className="h-4 w-4 accent-success" /><span className={`text-xs leading-5 ${item.checked ? "text-muted line-through" : "text-secondary"}`}>{item.label}</span></label>)}</div></div></section>}

        <div className="mt-6 flex justify-between gap-3"><Link href="/projects" className="inline-flex h-10 items-center gap-2 rounded-xl border border-subtle bg-surface px-3.5 text-[10px] font-semibold text-secondary hover:text-accent">Back to projects</Link><Link href="/progress" className="inline-flex h-10 items-center gap-2 rounded-xl text-[10px] font-semibold text-accent hover:text-accent-hover">View progress <ArrowRight size={13} /></Link></div>
      </>}
    </>}
  </div></ProfileRequired>;
}

function AnswerFeedback({ evaluation, onCopy, copied }: { evaluation: AnswerEvaluation; onCopy: () => void; copied: boolean }) {
  return <section className="mt-5 rounded-2xl border border-accent-border bg-accent-soft/50 p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-[9px] font-bold uppercase tracking-[0.14em] text-accent">AI answer feedback</div><div className="mt-1 text-2xl font-semibold text-primary">{evaluation.score}<span className="ml-1 text-xs font-medium text-muted">/ 10</span></div></div><span className="rounded-full bg-surface px-3 py-1.5 text-[9px] font-semibold text-accent">Use this to improve your next attempt</span></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-surface p-3.5"><h3 className="text-[10px] font-semibold text-success">What worked</h3><ul className="mt-2 space-y-1.5">{evaluation.strengths.map((item) => <li key={item} className="flex gap-2 text-[10px] leading-4 text-secondary"><CheckCircle2 size={12} className="mt-0.5 shrink-0 text-success" />{item}</li>)}</ul></div><div className="rounded-xl bg-surface p-3.5"><h3 className="text-[10px] font-semibold text-warning">Try next</h3><ul className="mt-2 space-y-1.5">{evaluation.improvements.map((item) => <li key={item} className="flex gap-2 text-[10px] leading-4 text-secondary"><Circle size={11} className="mt-0.5 shrink-0 text-warning" />{item}</li>)}</ul></div></div><div className="mt-3 rounded-xl border border-accent-border bg-surface p-3.5"><div className="flex items-center justify-between gap-2"><h3 className="text-[10px] font-semibold text-primary">A sharper version to learn from</h3><button type="button" onClick={onCopy} className="btn-primary inline-flex items-center gap-1 rounded-md px-2 py-1 text-[9px] font-semibold text-accent hover:bg-accent-soft">{copied ? <Check size={11} /> : <Copy size={11} />}{copied ? "Copied" : "Copy"}</button></div><p className="mt-2 whitespace-pre-line text-xs leading-5 text-secondary">{evaluation.refinedAnswer}</p></div></section>;
}
