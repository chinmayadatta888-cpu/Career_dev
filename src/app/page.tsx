"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Clock3, Compass, GraduationCap, Sparkles, UserRound } from "lucide-react";
import { useCareerContext } from "@/context/CareerContext";
import type { StudentProfile } from "@/types/career";
import { TagInput } from "@/components/TagInput";

const skillSuggestions = ["Python", "JavaScript", "HTML/CSS", "C++", "SQL", "Git", "Basic Mathematics"];
const interestSuggestions = ["AI/ML", "Web Dev", "Cybersecurity", "Cloud", "Data Science", "Problem Solving"];

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, hydrated, updateProfile, loadDemoProfile } = useCareerContext();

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
    router.push("/careers");
  };

  if (!hydrated) return <div className="mx-auto max-w-5xl animate-pulse"><div className="h-8 w-44 rounded bg-slate-200" /><div className="mt-6 h-[520px] rounded-2xl bg-slate-100" /></div>;

  return <div className="mx-auto max-w-5xl">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><div className="flex items-center gap-2 text-xs font-semibold text-indigo-600"><span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-50"><UserRound size={13} /></span> ONBOARDING</div><h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-[34px]">Build your career starting point</h1><p className="mt-2 text-sm leading-6 text-slate-500">A quick snapshot helps us make your next steps feel more like yours.</p></div>
      <button type="button" onClick={onDemo} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:text-indigo-700"><Sparkles size={14} className="text-indigo-600" /> Explore with a demo profile</button>
    </div>

    <form onSubmit={save} className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_295px]">
      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><UserRound size={17} /></span><div><h2 className="text-sm font-semibold">A bit about you</h2><p className="mt-0.5 text-xs text-slate-400">Your profile is saved only on this device.</p></div></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block"><span className="text-[13px] font-semibold text-slate-800">Your name</span><input required value={profile.name} onChange={(event) => update("name", event.target.value)} placeholder="e.g. Aarav Sharma" className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50" /></label>
            <label className="block"><span className="text-[13px] font-semibold text-slate-800">Education & year</span><div className="relative mt-2"><GraduationCap size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input required value={profile.education} onChange={(event) => update("education", event.target.value)} placeholder="e.g. B.Tech CSE, 2nd Year" className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50" /></div></label>
            <label className="block sm:col-span-2"><span className="text-[13px] font-semibold text-slate-800">Experience level</span><div className="mt-2 grid grid-cols-3 gap-2">{(["Beginner", "Intermediate", "Advanced"] as const).map((level) => <button key={level} type="button" onClick={() => update("experienceLevel", level)} className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${profile.experienceLevel === level ? "border-indigo-300 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-50" : "border-slate-200 text-slate-500 hover:border-slate-300"}`}>{level}</button>)}</div></label>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Compass size={17} /></span><div><h2 className="text-sm font-semibold">What you know & enjoy</h2><p className="mt-0.5 text-xs text-slate-400">It’s fine if you’re just getting started.</p></div></div>
          <div className="space-y-6"><TagInput label="Skills you have" hint="Add everything you’ve tried" values={profile.currentSkills} suggestions={skillSuggestions} onChange={(values) => update("currentSkills", values)} /><TagInput label="Topics that interest you" hint="Follow what makes you curious" values={profile.interests} suggestions={interestSuggestions} onChange={(values) => update("interests", values)} /></div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Sparkles size={16} /></span><div><h2 className="text-sm font-semibold">Where would you like to go?</h2><p className="mt-0.5 text-xs text-slate-400">We can help you figure this out as you explore.</p></div></div>
          <label className="block"><span className="text-[13px] font-semibold text-slate-800">Career goal</span><div className="mt-2 flex flex-col gap-2 sm:flex-row"><input value={profile.careerGoal === "Not sure" ? "" : profile.careerGoal} onChange={(event) => update("careerGoal", event.target.value)} placeholder="e.g. Work in AI, build web apps…" className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50" /><button type="button" onClick={() => update("careerGoal", profile.careerGoal === "Not sure" ? "" : "Not sure")} className={`h-11 shrink-0 rounded-xl border px-3.5 text-xs font-medium transition ${profile.careerGoal === "Not sure" ? "border-indigo-200 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}>{profile.careerGoal === "Not sure" ? <span className="inline-flex items-center gap-1.5"><Check size={13} /> Not sure yet</span> : "Not sure yet"}</button></div></label>
        </section>
      </div>

      <aside className="space-y-5 lg:sticky lg:top-[98px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Clock3 size={17} /></span><div><h2 className="text-sm font-semibold">Make it achievable</h2><p className="mt-0.5 text-xs text-slate-400">Set a pace that works for you.</p></div></div>
          <div className="mt-7"><div className="flex items-center justify-between"><label htmlFor="weekly-hours" className="text-xs font-semibold text-slate-700">Time each week</label><span className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-800">{profile.weeklyHours} hrs</span></div><input id="weekly-hours" type="range" min={2} max={40} step={1} value={profile.weeklyHours} onChange={(event) => update("weeklyHours", Number(event.target.value))} className="mt-4 w-full accent-indigo-600" /><div className="mt-1 flex justify-between text-[10px] text-slate-400"><span>2 hrs</span><span>40 hrs</span></div></div>
          <div className="mt-7"><div className="flex items-center justify-between"><label htmlFor="timeline" className="text-xs font-semibold text-slate-700">Target timeline</label><span className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-800">{profile.targetTimelineWeeks} weeks</span></div><input id="timeline" type="range" min={4} max={24} step={1} value={profile.targetTimelineWeeks} onChange={(event) => update("targetTimelineWeeks", Number(event.target.value))} className="mt-4 w-full accent-indigo-600" /><div className="mt-1 flex justify-between text-[10px] text-slate-400"><span>4 weeks</span><span>24 weeks</span></div></div>
          <div className="mt-7 rounded-xl bg-emerald-50 p-3.5"><div className="text-[11px] font-semibold text-emerald-900">Small steps count</div><p className="mt-1 text-[11px] leading-5 text-emerald-800/75">We’ll shape your plan around your time and experience.</p></div>
          <button type="submit" disabled={!profile.name.trim() || !profile.education.trim()} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300">Save & discover careers <ArrowRight size={16} /></button>
        </section>
        <div className="rounded-xl px-2 text-[11px] leading-5 text-slate-400">No account needed. Your profile and progress stay in this browser.</div>
      </aside>
    </form>
  </div>;
}
