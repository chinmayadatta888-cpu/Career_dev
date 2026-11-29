"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Clock3,
  Compass,
  ExternalLink,
  FileUp,
  Code2,
  GraduationCap,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  Target,
  UploadCloud,
  UserRound,
} from "lucide-react";
import { useCareerContext } from "@/context/CareerContext";
import { useToast } from "@/context/ToastContext";
import type { GitHubVerification, ResumeProject, StudentProfile } from "@/types/career";
import { TagInput } from "@/components/TagInput";

const skillSuggestions = ["Python", "JavaScript", "HTML/CSS", "C++", "SQL", "Git", "Basic Mathematics"];
const interestSuggestions = ["AI/ML", "Web Dev", "Cybersecurity", "Cloud", "Data Science", "Problem Solving"];
const guideSteps = [
  { number: "01", title: "Import your reality", detail: "Add a resume and verify public GitHub work.", icon: FileUp, tint: "bg-accent-soft text-accent" },
  { number: "02", title: "Diagnose & plan", detail: "Find skill gaps and build a time-aware roadmap.", icon: Target, tint: "bg-success-soft text-success" },
  { number: "03", title: "Beat the committee", detail: "Practice interviews and defend your work under pressure.", icon: Compass, tint: "bg-warning-soft text-warning" },
];

type ParsedResume = {
  name?: string;
  education?: string;
  currentSkills?: string[];
  interests?: string[];
  experienceLevel?: StudentProfile["experienceLevel"];
  careerGoal?: string;
  resumeProjects?: ResumeProject[];
};

function mergeUnique(existing: string[], incoming: string[]) {
  const values = new Map<string, string>();
  for (const value of [...existing, ...incoming]) {
    const clean = value.trim();
    if (clean && !values.has(clean.toLowerCase())) values.set(clean.toLowerCase(), clean);
  }
  return [...values.values()];
}

export default function OnboardingPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { profile, hydrated, updateProfile, loadDemoProfile, resumeProjects, setResumeProjects, githubVerification, setGithubVerification, resetForNewProfile, resetVersion } = useCareerContext();
  const uploadInput = useRef<HTMLInputElement>(null);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeError, setResumeError] = useState("");
  const [resumeParsed, setResumeParsed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [githubUsername, setGithubUsername] = useState(githubVerification?.username ?? "");
  const [githubUsernameEdited, setGithubUsernameEdited] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubError, setGithubError] = useState("");

  useEffect(() => {
    if (resetVersion === 0) return;
    if (uploadInput.current) uploadInput.current.value = "";
    setResumeLoading(false);
    setResumeError("");
    setResumeParsed(false);
    setDragging(false);
    setGithubUsername("");
    setGithubUsernameEdited(false);
    setGithubLoading(false);
    setGithubError("");
  }, [resetVersion]);

  const update = <K extends keyof StudentProfile>(key: K, value: StudentProfile[K]) => {
    updateProfile({ ...profile, [key]: value });
  };

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = { ...profile, name: profile.name.trim(), education: profile.education.trim(), careerGoal: profile.careerGoal.trim() || "Not sure" };
    if (!next.name || !next.education) return;
    updateProfile(next);
    router.push("/careers");
  };

  const onDemo = () => {
    loadDemoProfile();
    setGithubUsername("");
    setGithubUsernameEdited(false);
    router.push("/careers");
  };

  const clearProfile = () => {
    resetForNewProfile();
    showToast("Fields cleared — previous profile saved.");
  };

  const parseResume = async (file: File) => {
    setResumeError("");
    setResumeParsed(false);
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setResumeError("Choose a PDF file to import your resume.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setResumeError("This PDF is larger than 5 MB. Choose a smaller file.");
      return;
    }

    setResumeLoading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("The file could not be read."));
        reader.onerror = () => reject(new Error("The file could not be read."));
        reader.readAsDataURL(file);
      });
      const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
      const response = await fetch("/api/profile/parse-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, base64 }),
      });
      const result = await response.json() as { profile?: ParsedResume; resumeProjects?: ResumeProject[]; error?: string };
      if (!response.ok || !result.profile) throw new Error(result.error || "The resume could not be parsed.");
      const parsed = result.profile;
      updateProfile({
        ...profile,
        name: parsed.name?.trim() || profile.name,
        education: parsed.education?.trim() || profile.education,
        currentSkills: mergeUnique(profile.currentSkills, parsed.currentSkills ?? []),
        interests: mergeUnique(profile.interests, parsed.interests ?? []),
        experienceLevel: parsed.experienceLevel ?? profile.experienceLevel,
        careerGoal: parsed.careerGoal?.trim() || profile.careerGoal,
      });
      setResumeProjects(Array.isArray(result.resumeProjects) ? result.resumeProjects : []);
      setResumeParsed(true);
      showToast("Resume parsed — review the imported details");
    } catch (error) {
      setResumeError(error instanceof Error ? error.message : "The resume could not be parsed.");
    } finally {
      setResumeLoading(false);
    }
  };

  const onFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (file) void parseResume(file);
    event.currentTarget.value = "";
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void parseResume(file);
  };

  const scanGitHub = async () => {
    const username = (githubUsernameEdited ? githubUsername : githubVerification?.username ?? githubUsername).trim();
    if (!username) return;
    setGithubLoading(true);
    setGithubError("");
    try {
      const response = await fetch("/api/profile/github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const result = await response.json() as { verification?: GitHubVerification; error?: string };
      if (!response.ok || !result.verification) throw new Error(result.error || "GitHub repositories could not be scanned.");
      const verification = result.verification;
      setGithubVerification(verification);
      setGithubUsername(verification.username);
      setGithubUsernameEdited(true);
      updateProfile({ ...profile, currentSkills: mergeUnique(profile.currentSkills, verification.topLanguages) });
      showToast(`GitHub scanned · ${verification.publicRepoCount} public repositories`);
    } catch (error) {
      setGithubError(error instanceof Error ? error.message : "GitHub repositories could not be scanned.");
    } finally {
      setGithubLoading(false);
    }
  };

  if (!hydrated) return <div className="mx-auto max-w-5xl animate-pulse"><div className="h-8 w-56 rounded bg-hover" /><div className="mt-6 h-[520px] rounded-2xl bg-hover" /></div>;

  return <div className="mx-auto max-w-6xl pb-2">
    <section className="bento-card rounded-[28px] p-6 sm:p-9">
      <div className="max-w-3xl"><div className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-accent"><Sparkles size={13} /> CareerCompass · your next move, mapped</div><h1 className="mt-4 text-3xl font-semibold tracking-tight text-primary sm:text-[40px]">Turn your real experience into a clearer career path.</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-secondary">Import what you’ve done, see what your target role asks for, then build a plan you can prove in an interview.</p></div>
      <div className="mt-7 grid gap-3 md:grid-cols-3">{guideSteps.map(({ number, title, detail, icon: Icon, tint }) => <article key={number} className="bento-tile p-4"><div className="flex items-center justify-between"><span className="text-[10px] font-bold tracking-[0.14em] text-muted">{number}</span><span className={`flex h-8 w-8 items-center justify-center rounded-xl ${tint}`}><Icon size={16} /></span></div><h2 className="mt-3 text-[13px] font-semibold text-primary">{title}</h2><p className="mt-1 text-[11px] leading-5 text-muted">{detail}</p></article>)}</div>
      <button type="button" onClick={onDemo} className="mt-5 text-[11px] font-medium text-muted underline decoration-border-strong underline-offset-4 transition hover:text-accent">Just exploring? Load a sample student profile</button>
    </section>

    <section className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
      <article className="bento-card p-5 sm:p-6 lg:col-span-6">
        <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><FileUp size={18} /></span><div><h2 className="text-sm font-semibold text-primary">Import your resume</h2><p className="mt-1 text-xs leading-5 text-muted">We’ll extract the basics and projects. Review every field before you continue.</p></div></div>
        <input ref={uploadInput} type="file" accept=".pdf,application/pdf" className="sr-only" onChange={onFileInput} />
        <div onDragEnter={(event) => { event.preventDefault(); setDragging(true); }} onDragOver={(event) => event.preventDefault()} onDragLeave={(event) => { if (event.currentTarget === event.target) setDragging(false); }} onDrop={onDrop} className={`mt-4 rounded-2xl border border-dashed p-5 text-center transition ${dragging ? "border-accent-border bg-accent-soft" : "border-strong bg-subtle/70"}`}>
          <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-accent shadow-sm"><UploadCloud size={18} /></span><p className="mt-2 text-xs font-semibold text-primary">Drop a PDF here</p><p className="mt-1 text-[10px] text-muted">PDF only · up to 5 MB</p><button type="button" onClick={() => uploadInput.current?.click()} disabled={resumeLoading} className="btn-secondary mt-3 h-9">{resumeLoading ? <><LoaderCircle size={13} className="animate-spin" />Parsing resume…</> : "Choose PDF"}</button>
        </div>
        {resumeParsed && <div role="status" className="mt-3 flex items-center gap-2 rounded-xl border border-success-border bg-success-soft px-3.5 py-2.5 text-[11px] font-semibold text-success"><Check size={14} />Resume parsed — review &amp; edit below</div>}
        {resumeError && <p role="alert" className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[10px] leading-4 text-danger">{resumeError}</p>}
        {resumeProjects.length > 0 && <div className="mt-4"><div className="mb-2 text-[9px] font-bold uppercase tracking-wider text-muted">Resume projects detected</div><div className="flex flex-wrap gap-1.5">{resumeProjects.map((project) => <span key={`${project.name}-${project.summary}`} title={project.summary} className="rounded-full border border-accent-border bg-accent-soft px-2.5 py-1 text-[9px] font-medium text-accent-hover">{project.name}</span>)}</div></div>}
      </article>

      <article className="bento-card p-5 sm:p-6 lg:col-span-6">
        <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary-fill text-secondary-fg"><Code2 size={18} /></span><div><h2 className="text-sm font-semibold text-primary">Verify with GitHub</h2><p className="mt-1 text-xs leading-5 text-muted">Scan your recent public repositories and add their languages to your profile.</p></div></div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row"><div className="relative min-w-0 flex-1"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted">github.com/</span><input value={githubUsernameEdited ? githubUsername : githubVerification?.username ?? githubUsername} onChange={(event) => { setGithubUsername(event.target.value); setGithubUsernameEdited(true); }} onKeyDown={(event) => { if (event.key === "Enter") void scanGitHub(); }} aria-label="GitHub username" placeholder="username" className="h-10 w-full rounded-xl border border-subtle bg-surface pl-[88px] pr-3 text-xs outline-none focus:border-accent-border focus:ring-4 focus:ring-accent-soft" /></div><button type="button" onClick={() => void scanGitHub()} disabled={!(githubUsernameEdited ? githubUsername : githubVerification?.username ?? githubUsername).trim() || githubLoading} className="btn-primary inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-[11px] font-semibold text-secondary-fg transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50">{githubLoading ? <LoaderCircle size={13} className="animate-spin" /> : <Code2 size={13} />}{githubLoading ? "Scanning…" : "Scan Repositories"}</button></div>
        {githubError && <p role="alert" className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[10px] leading-4 text-danger">{githubError}</p>}
        {githubVerification && <div className="mt-4 rounded-xl border border-success-border bg-success-soft/60 p-3.5"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-[11px] font-semibold text-success"><Check size={13} />Verified public profile <a href={`https://github.com/${githubVerification.username}`} target="_blank" rel="noreferrer" className="underline underline-offset-2">@{githubVerification.username}</a></div><span className="rounded-full bg-surface px-2 py-1 text-[9px] font-semibold text-success">{githubVerification.publicRepoCount} public repos</span></div>
          {githubVerification.topLanguages.length > 0 && <div className="mt-2.5 flex flex-wrap gap-1.5">{githubVerification.topLanguages.map((language) => <span key={language} className="rounded-full border border-success-border bg-surface px-2 py-1 text-[9px] font-medium text-success">{language} · added to skills</span>)}</div>}
          <div className="mt-3 space-y-1.5">{githubVerification.repos.map((repo) => <a key={repo.url} href={repo.url} target="_blank" rel="noreferrer" className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-surface px-2.5 py-2 text-[9px] text-secondary transition hover:text-accent"><span className="font-semibold text-primary">{repo.name}</span>{repo.language && <span className="rounded-full bg-hover px-1.5 py-0.5">{repo.language}</span>}<span>★ {repo.stars}</span><span className="ml-auto text-muted">Updated {new Date(repo.updatedAt).toLocaleDateString()}</span><ExternalLink size={10} /></a>)}</div>
        </div>}
      </article>
    </section>

    <form onSubmit={save} className="mt-8 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_295px]">
      <div className="space-y-5">
        <section className="bento-card p-5 sm:p-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-subtle pb-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent"><UserRound size={17} /></span><div><h2 className="text-sm font-semibold">Your profile</h2><p className="mt-0.5 text-xs text-muted">Imported information stays editable and saves on this device.</p></div></div><button type="button" onClick={clearProfile} className="btn-secondary inline-flex h-9 shrink-0 items-center gap-1.5 px-2.5 text-[10px] sm:px-3"><RotateCcw size={13} />Clear / New Profile</button></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block"><span className="text-[13px] font-semibold text-primary">Your name</span><input required value={profile.name} onChange={(event) => update("name", event.target.value)} placeholder="e.g. Aarav Sharma" className="mt-2 h-11 w-full rounded-xl border border-subtle bg-surface px-3.5 text-sm outline-none transition placeholder:text-muted focus:border-accent-border focus:ring-4 focus:ring-accent-soft" /></label>
            <label className="block"><span className="text-[13px] font-semibold text-primary">Education &amp; year</span><div className="relative mt-2"><GraduationCap size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input required value={profile.education} onChange={(event) => update("education", event.target.value)} placeholder="e.g. B.Tech CSE, 2nd Year" className="h-11 w-full rounded-xl border border-subtle bg-surface pl-10 pr-3 text-sm outline-none transition placeholder:text-muted focus:border-accent-border focus:ring-4 focus:ring-accent-soft" /></div></label>
            <label className="block sm:col-span-2"><span className="text-[13px] font-semibold text-primary">Experience level</span><div className="mt-2 grid grid-cols-3 gap-2">{(["Beginner", "Intermediate", "Advanced"] as const).map((level) => <button key={level} type="button" onClick={() => update("experienceLevel", level)} className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${profile.experienceLevel === level ? "border-accent-border bg-accent-soft text-accent ring-2 ring-accent-soft" : "border-subtle bg-surface text-muted hover:border-strong"}`}>{level}</button>)}</div></label>
          </div>
        </section>

        <section className="bento-card p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3 border-b border-subtle pb-4"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-success-soft text-success"><Compass size={17} /></span><div><h2 className="text-sm font-semibold">Skills &amp; interests</h2><p className="mt-0.5 text-xs text-muted">GitHub languages and resume skills are merged here for your review.</p></div></div>
          <div className="space-y-6"><TagInput label="Skills you have" hint="Add everything you’ve tried" values={profile.currentSkills} suggestions={skillSuggestions} onChange={(values) => update("currentSkills", values)} /><TagInput label="Topics that interest you" hint="Follow what makes you curious" values={profile.interests} suggestions={interestSuggestions} onChange={(values) => update("interests", values)} /></div>
        </section>

        <section className="bento-card p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3 border-b border-subtle pb-4"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning-soft text-warning"><Sparkles size={16} /></span><div><h2 className="text-sm font-semibold">Career direction</h2><p className="mt-0.5 text-xs text-muted">We can help you figure this out as you explore.</p></div></div>
          <label className="block"><span className="text-[13px] font-semibold text-primary">Career goal</span><div className="mt-2 flex flex-col gap-2 sm:flex-row"><input value={profile.careerGoal === "Not sure" ? "" : profile.careerGoal} onChange={(event) => update("careerGoal", event.target.value)} placeholder="e.g. Work in AI, build web apps…" className="h-11 min-w-0 flex-1 rounded-xl border border-subtle bg-surface px-3.5 text-sm outline-none placeholder:text-muted focus:border-accent-border focus:ring-4 focus:ring-accent-soft" /><button type="button" onClick={() => update("careerGoal", profile.careerGoal === "Not sure" ? "" : "Not sure")} className={`h-11 shrink-0 rounded-xl border px-3.5 text-xs font-medium transition ${profile.careerGoal === "Not sure" ? "border-accent-border bg-accent-soft text-accent" : "border-subtle bg-surface text-muted hover:bg-subtle"}`}>{profile.careerGoal === "Not sure" ? <span className="inline-flex items-center gap-1.5"><Check size={13} /> Not sure yet</span> : "Not sure yet"}</button></div></label>
        </section>
      </div>

      <aside className="space-y-5 lg:sticky lg:top-[88px]">
        <section className="bento-card p-5 sm:p-6">
          <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning-soft text-warning"><Clock3 size={17} /></span><div><h2 className="text-sm font-semibold">Make it achievable</h2><p className="mt-0.5 text-xs text-muted">Set a pace that works for you.</p></div></div>
          <div className="mt-7"><div className="flex items-center justify-between"><label htmlFor="weekly-hours" className="text-xs font-semibold text-secondary">Time each week</label><span className="rounded-lg bg-subtle px-2.5 py-1.5 text-xs font-bold text-primary">{profile.weeklyHours} hrs</span></div><input id="weekly-hours" type="range" min={2} max={40} step={1} value={profile.weeklyHours} onChange={(event) => update("weeklyHours", Number(event.target.value))} className="mt-4 w-full accent-accent" /><div className="mt-1 flex justify-between text-[10px] text-muted"><span>2 hrs</span><span>40 hrs</span></div></div>
          <div className="mt-7"><div className="flex items-center justify-between"><label htmlFor="timeline" className="text-xs font-semibold text-secondary">Target timeline</label><span className="rounded-lg bg-subtle px-2.5 py-1.5 text-xs font-bold text-primary">{profile.targetTimelineWeeks} weeks</span></div><input id="timeline" type="range" min={4} max={24} step={1} value={profile.targetTimelineWeeks} onChange={(event) => update("targetTimelineWeeks", Number(event.target.value))} className="mt-4 w-full accent-accent" /><div className="mt-1 flex justify-between text-[10px] text-muted"><span>4 weeks</span><span>24 weeks</span></div></div>
          <div className="mt-7 rounded-xl bg-success-soft p-3.5"><div className="text-[11px] font-semibold text-success">Small steps count</div><p className="mt-1 text-[11px] leading-5 text-success/75">We’ll shape your plan around your time and experience.</p></div>
          <button type="submit" disabled={!profile.name.trim() || !profile.education.trim()} className="btn-primary mt-6 h-12 w-full text-sm">Save &amp; discover careers <ArrowRight size={16} /></button>
        </section>
        <div className="rounded-xl px-2 text-[11px] leading-5 text-muted">No account needed. Your profile and progress stay in this browser.</div>
      </aside>
    </form>
  </div>;
}
