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
  { id: "reset", label: "Reset / New Profile", description: "Save this profile, then start fresh", action: "reset", icon: RotateCcw },
];

export function CommandPalette() {
  const router = useRouter();
  const { loadDemoProfile, resetForNewProfile } = useCareerContext();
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
      resetForNewProfile();
      router.push("/");
      showToast("Fields cleared — previous profile saved.");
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
    <button type="button" onClick={() => setOpen(true)} aria-label="Search or jump to a page, Command K" title="Search / Jump · ⌘K" className="btn-secondary inline-flex h-9 items-center gap-2 rounded-lg border border-subtle bg-surface px-2.5 text-[10px] font-medium text-muted transition hover:border-strong hover:bg-subtle hover:text-primary sm:px-3">
      <Search size={13} /><span className="hidden sm:inline">Search / Jump</span><kbd className="hidden rounded border border-subtle bg-subtle px-1.5 py-0.5 font-mono text-[9px] text-muted sm:ml-1 sm:inline">⌘K</kbd>
    </button>
    {open && <div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/35 px-4 pt-[12vh] backdrop-blur-[2px] sm:pt-[16vh]" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="command-palette-title" className="w-full max-w-xl overflow-hidden rounded-2xl border border-subtle bg-surface shadow-2xl shadow-black/20">
        <h2 id="command-palette-title" className="sr-only">Search or jump</h2>
        <div className="flex items-center gap-3 border-b border-subtle px-4">
          <Search size={17} className="shrink-0 text-muted" />
          <input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={onInputKeyDown} placeholder="Jump to a page or action…" aria-label="Search pages and actions" role="combobox" aria-expanded="true" aria-controls="command-palette-options" aria-activedescendant={filteredItems[activeIndex] ? `command-${filteredItems[activeIndex].id}` : undefined} className="h-14 min-w-0 flex-1 bg-transparent text-sm text-primary outline-none placeholder:text-muted" />
          <button type="button" onClick={() => setOpen(false)} aria-label="Close command palette" className="rounded-md p-1.5 text-muted transition hover:bg-hover hover:text-secondary"><X size={15} /></button>
        </div>
        <div id="command-palette-options" role="listbox" className="max-h-[min(60vh,28rem)] overflow-y-auto p-2">
          {filteredItems.length ? filteredItems.map((item, index) => {
            const Icon = item.icon;
            return <button key={item.id} id={`command-${item.id}`} type="button" role="option" aria-selected={index === activeIndex} onMouseEnter={() => setActiveIndex(index)} onClick={() => execute(item)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${index === activeIndex ? "bg-hover" : "hover:bg-subtle"}`}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-muted shadow-sm"><Icon size={15} /></span>
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-primary">{item.label}</span><span className="mt-0.5 block text-[10px] text-muted">{item.description}</span></span>
              {item.href && <span className="text-[9px] font-medium text-muted">{item.href}</span>}
              {index === activeIndex && <ArrowRight size={13} className="text-accent" />}
            </button>;
          }) : <p className="px-3 py-8 text-center text-xs text-muted">No pages or actions match “{query}”.</p>}
        </div>
        <div className="flex items-center justify-between border-t border-subtle px-4 py-2 text-[9px] text-muted"><span>Navigate with ↑ ↓, select with Enter</span><span>Esc to close</span></div>
      </section>
    </div>}
  </>;
}
