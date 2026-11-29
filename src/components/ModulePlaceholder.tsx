"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock3, Sparkles } from "lucide-react";
import { ProfileRequired } from "@/components/ProfileRequired";

export function ModulePlaceholder({
  eyebrow,
  title,
  description,
  step,
  bullets,
  nextHref,
  nextLabel,
}: {
  eyebrow: string;
  title: string;
  description: string;
  step: string;
  bullets: string[];
  nextHref: string;
  nextLabel: string;
}) {
  return <ProfileRequired><div className="mx-auto max-w-5xl">
    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600"><Clock3 size={14} /> {eyebrow}<span className="rounded-md bg-indigo-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider">Step {step}</span></div>
    <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{title}</h1>
    <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">{description}</p>
    <div className="mt-9 grid gap-6 md:grid-cols-[1fr_280px]">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Sparkles size={20} /></span><div><h2 className="text-base font-semibold">Your workspace is ready</h2><p className="mt-1 text-sm leading-6 text-slate-500">We’ll use your profile and target role to make this step relevant to you.</p></div></div>
        <div className="mt-7 space-y-3">{bullets.map((bullet) => <div key={bullet} className="flex gap-3 text-sm text-slate-600"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" />{bullet}</div>)}</div>
      </section>
      <aside className="flex flex-col justify-between rounded-2xl bg-slate-900 p-6 text-white"><div><div className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Coming next</div><div className="mt-4 text-xl font-semibold">{nextLabel}</div><p className="mt-2 text-sm leading-6 text-slate-400">Your path is built one practical step at a time.</p></div><Link href={nextHref} className="mt-8 inline-flex items-center justify-between rounded-xl bg-white px-4 py-3 text-xs font-semibold text-slate-900 transition hover:bg-indigo-50">Continue your journey <ArrowRight size={15} /></Link></aside>
    </div>
  </div></ProfileRequired>;
}
