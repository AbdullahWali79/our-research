"use client";
import { useEffect, useState } from "react";

const KEY = "reloaded-at";
// React error 412 is "Connection closed": the page was cut off on its way here.
const isLoadFailure = (e: unknown) => e instanceof Error && (e.name === "ChunkLoadError" || /loading (css )?chunk|connection closed|react error #412|failed to fetch/i.test(e.message));

/** Shown when a page breaks. A page or script that did not fully arrive (slow network, or a new version went live) gets one automatic reload. */
export default function ErrorPage({ error }: { error: unknown }) {
  const [reloading, setReloading] = useState(false);
  useEffect(() => {
    console.error(error);
    if (!isLoadFailure(error)) return;
    try {
      if (Date.now() - Number(sessionStorage.getItem(KEY)) < 60_000) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch { return; } // without storage a reload could repeat forever
    setReloading(true);
    window.location.reload();
  }, [error]);
  const digest = (error as { digest?: string } | null)?.digest;
  return (
    <div className="door"><h1>{reloading ? "Loading again…" : "This page did not load"}</h1>
      <div className="sheet stack">
        <p>{isLoadFailure(error) ? "Part of the page did not arrive. Check your internet connection, then reload." : "Something went wrong on this page. Your saved work is safe."}</p>
        <div className="row"><button className="btn" onClick={() => window.location.reload()}>Reload</button><a className="btn plain" href="/projects">Go to projects</a></div>
        <p className="soft small">Details: {digest ? `server error ${digest}` : error instanceof Error ? error.message.slice(0, 200) : "unknown"}</p>
      </div>
    </div>
  );
}
