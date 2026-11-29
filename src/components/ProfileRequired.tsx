"use client";

import Link from "next/link";
import { ArrowRight, UserRound } from "lucide-react";
import { useCareerContext } from "@/context/CareerContext";

export function ProfileRequired({ children }: { children: React.ReactNode }) {
  const { profile, hydrated } = useCareerContext();
  if (!hydrated) return <div className="mx-auto max-w-5xl animate-pulse"><div className="h-9 w-64 rounded bg-slate-200" /><div className="mt-5 h-48 rounded-2xl bg-slate-100" /></div>;
  if (!profile.name.trim()) return <div className="mx-auto flex min-h-[55vh] max-w-xl flex-col items-center justify-center text-center"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><UserRound size={24} /></div><h1 className="mt-5 text-2xl font-semibold tracking-tight">Let’s start with your profile</h1><p className="mt-2 max-w-md text-sm leading-6 text-slate-500">A few details help CareerCompass shape recommendations around where you are and where you want to go.</p><Link href="/" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700">Set up your profile <ArrowRight size={16} /></Link></div>;
  return children;
}
