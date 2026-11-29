"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpenCheck, BriefcaseBusiness, ChartNoAxesCombined, Compass, GraduationCap, Gavel, House, ListChecks, Map, RotateCcw, Search, Sparkles, X, type LucideIcon } from "lucide-react";
import { useCareerContext } from "@/context/CareerContext";
import { useToast } from "@/context/ToastContext";

type PaletteItem = { id: string; label: string; description: string; icon: LucideIcon; href?: string; action?: "demo" | "reset" };

const paletteItems: PaletteItem[] = [
  { id: "home", label: "Profile & Import", description: "Home", href: "/", icon: House },
  { id: "careers", label: "Career matches", description: "Explore directions", href: "/careers", icon: Compass },
  { id: "assessment", label: "Skill assessment", description: "Check your baseline", href: "/assessment", icon: ListChecks },
  { id: "skill-gap", label: "Skill gap analysis", description: "See what to build next", href: "/skill-gap", icon: ChartNoAxesCombined },
  { id: "roadmap", label: "Learning roadmap", description: "Review your timeline", href: "/roadmap", icon: Map },
  { id: "projects", label: "Practical projects", description: "Build portfolio evidence", href: "/projects", icon: BriefcaseBusiness },
  { id: "progress", label: "Progress dashboard", description: "Review your activity", href: "/progress", icon: BookOpenCheck },
  { id: "prep", label: "Interview prep", description: "Practice for opportunities", href: "/prep", icon: GraduationCap },
  { id: "committee", label: "Hiring committee", description: "Pressure-test your packet", href: "/committee", icon: Gavel },
  { id: "demo", label: "Load demo profile", description: "Use a sample student profile", action: "demo", icon: Sparkles },
  { id: "reset", label: "Reset workspace", description: "Clear saved profile and progress", action: "reset", icon: RotateCcw },
];

export function CommandPalette() {
  const router = useRouter();
  const { loadDemoProfile, resetAll } = useCareerContext();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return paletteItems;
    return paletteItems.filter((item) => `${item.label} ${item.description} ${item.href ?? ""}`.toLowerCase().includes(normalized));
  }, [query]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      } else if (event.key === "Escape" && open) {
        event.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    inputRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open]);

  useEffect(() => setActiveIndex(0), [query]);

  const execute = (item: PaletteItem) => {
    setOpen(false);
    if (item.href) {
      router.push(item.href);
      return;
    }
    if (item.action === "demo") {
      loadDemoProfile();
      router.push("/");
      showToast("Demo profile loaded");
    } else if (item.action === "reset") {
      resetAll();
      router.push("/");
      showToast("Workspace reset", "neutral");
    }
  };

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(0, Math.min(current + 1, filteredItems.length - 1)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter" && filteredItems[activeIndex]) {
      event.preventDefault();
      execute(filteredItems[activeIndex]);
    }
  };

  return <>
    <button type="button" onClick={() => setOpen(true)} aria-label="Search or jump to a page, Command K" className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 text-[10px] font-medium text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 sm:px-3">
      <Search size={13} /><span>Search / Jump</span><kbd className="ml-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">⌘K</kbd>
    </button>
    {open && <div className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/35 px-4 pt-[12vh] backdrop-blur-[2px] sm:pt-[16vh]" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="command-palette-title" className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20">
        <h2 id="command-palette-title" className="sr-only">Search or jump</h2>
        <div className="flex items-center gap-3 border-b border-slate-100 px-4">
          <Search size={17} className="shrink-0 text-slate-400" />
          <input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={onInputKeyDown} placeholder="Jump to a page or action…" aria-label="Search pages and actions" role="combobox" aria-expanded="true" aria-controls="command-palette-options" aria-activedescendant={filteredItems[activeIndex] ? `command-${filteredItems[activeIndex].id}` : undefined} className="h-14 min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400" />
          <button type="button" onClick={() => setOpen(false)} aria-label="Close command palette" className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={15} /></button>
        </div>
        <div id="command-palette-options" role="listbox" className="max-h-[min(60vh,28rem)] overflow-y-auto p-2">
          {filteredItems.length ? filteredItems.map((item, index) => {
            const Icon = item.icon;
            return <button key={item.id} id={`command-${item.id}`} type="button" role="option" aria-selected={index === activeIndex} onMouseEnter={() => setActiveIndex(index)} onClick={() => execute(item)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${index === activeIndex ? "bg-slate-100" : "hover:bg-slate-50"}`}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm"><Icon size={15} /></span>
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-slate-800">{item.label}</span><span className="mt-0.5 block text-[10px] text-slate-400">{item.description}</span></span>
              {item.href && <span className="text-[9px] font-medium text-slate-400">{item.href}</span>}
              {index === activeIndex && <ArrowRight size={13} className="text-indigo-600" />}
            </button>;
          }) : <p className="px-3 py-8 text-center text-xs text-slate-500">No pages or actions match “{query}”.</p>}
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-[9px] text-slate-400"><span>Navigate with ↑ ↓, select with Enter</span><span>Esc to close</span></div>
      </section>
    </div>}
  </>;
}
