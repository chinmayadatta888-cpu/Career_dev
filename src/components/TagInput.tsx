"use client";

import { useState, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";

export function TagInput({
  label,
  hint,
  values,
  suggestions,
  onChange,
}: {
  label: string;
  hint: string;
  values: string[];
  suggestions: string[];
  onChange: (values: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const add = (value: string) => {
    const clean = value.trim().replace(/,$/, "");
    if (clean && !values.some((item) => item.toLowerCase() === clean.toLowerCase())) onChange([...values, clean]);
    setDraft("");
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") { event.preventDefault(); add(draft); }
    if (event.key === "Backspace" && !draft && values.length) onChange(values.slice(0, -1));
  };

  return <div>
    <div className="flex items-baseline justify-between gap-3"><label className="text-[13px] font-semibold text-slate-800">{label}</label><span className="text-[11px] text-slate-400">{hint}</span></div>
    <div className="mt-2 flex min-h-12 flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm transition focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-50">
      {values.map((value) => <span key={value} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700">{value}<button type="button" aria-label={`Remove ${value}`} onClick={() => onChange(values.filter((item) => item !== value))} className="rounded-full text-indigo-400 hover:text-indigo-800"><X size={13} /></button></span>)}
      <input value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onKeyDown} onBlur={() => draft && add(draft)} placeholder={values.length ? "Add another…" : "Type and press Enter"} className="min-w-[145px] flex-1 border-0 bg-transparent px-1 py-1 text-xs text-slate-800 outline-none placeholder:text-slate-400" />
    </div>
    <div className="mt-2.5 flex flex-wrap gap-1.5">{suggestions.map((suggestion) => {
      const selected = values.some((item) => item.toLowerCase() === suggestion.toLowerCase());
      return <button key={suggestion} type="button" disabled={selected} onClick={() => add(suggestion)} className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-medium transition ${selected ? "border-slate-100 bg-slate-50 text-slate-300" : "border-slate-200 bg-white text-slate-500 hover:border-indigo-200 hover:text-indigo-700"}`}><Plus size={11} />{suggestion}</button>;
    })}</div>
  </div>;
}
