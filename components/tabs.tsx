"use client";
import { useEffect, useId, useRef, useState } from "react";

export type Tab = { key: string; label: string; count?: number; empty: string; rows: React.ReactNode[]; more?: React.ReactNode };
const ROW = 48, BELOW = 72; // a row, and the pager with the space under it; .mini in globals.css uses the same row height

/** One panel at a time, as many rows per page as fit on this screen, so nobody has to scroll. */
export function Tabs({ label, tabs }: { label: string; tabs: Tab[] }) {
  const id = useId();
  const [key, setKey] = useState(tabs[0].key);
  const [page, setPage] = useState(0);
  const tab = tabs.find((t) => t.key === key) ?? tabs[0];
  const [fits, setFits] = useState(5);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const measure = () => {
      const top = panel.current!.getBoundingClientRect().top + window.scrollY;
      setFits(Math.min(12, Math.max(3, Math.floor((window.innerHeight - top - BELOW) / ROW))));
    };
    measure();
    // Anything above the panel can change its height: a wrapped menu, a new handover, the font arriving.
    const watch = new ResizeObserver(measure);
    watch.observe(document.body);
    window.addEventListener("resize", measure);
    return () => { watch.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  const pages = Math.max(1, Math.ceil(tab.rows.length / fits)), at = Math.min(page, pages - 1);
  const open = (t: Tab) => { setKey(t.key); setPage(0); };
  return (
    <section className="sheet tabbed">
      <div role="tablist" aria-label={label} onKeyDown={(e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        const to = (tabs.indexOf(tab) + step + tabs.length) % tabs.length;
        open(tabs[to]); (e.currentTarget.children[to] as HTMLElement).focus();
      }}>
        {tabs.map((t) => <button key={t.key} type="button" role="tab" id={`${id}${t.key}`} aria-controls={`${id}panel`} aria-selected={t === tab} tabIndex={t === tab ? 0 : -1} onClick={() => open(t)}>{t.label}{t.count !== undefined && <span> {t.count}</span>}</button>)}
      </div>
      <div ref={panel} role="tabpanel" id={`${id}panel`} aria-labelledby={`${id}${tab.key}`}>
        {tab.rows.length ? <ul key={tab.key} className="mini">{tab.rows.slice(at * fits, (at + 1) * fits)}</ul> : <p className="soft" style={{ padding: "12px 0" }}>{tab.empty}</p>}
        {(pages > 1 || tab.more) && <div className="split small pager">
          {pages > 1 ? <span className="row"><button type="button" className="btn sm plain" disabled={!at} onClick={() => setPage(at - 1)}>Previous</button>{at + 1} of {pages}<button type="button" className="btn sm plain" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>Next</button></span> : <span />}
          {tab.more}
        </div>}
      </div>
    </section>
  );
}
