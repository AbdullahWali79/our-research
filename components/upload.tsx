"use client";
import { useState } from "react";
import { finishUpload, startUpload, type Result } from "@/app/actions";
import { Message } from "./form";

export function Upload({ projectId }: { projectId: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);
  async function send(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true); setResult(null);
    try {
      const start = await startUpload(projectId, { name: file.name, size: file.size, type: file.type });
      if ("error" in start) return setResult({ error: start.error });
      const put = await fetch(start.url, { method: "PUT", body: file, headers: { "content-type": start.type } });
      setResult(put.ok ? await finishUpload(projectId, start.id, file.name, start.type) : { error: "The upload failed. Try again." });
    } catch {
      setResult({ error: "The upload failed. Check your connection and try again." });
    } finally {
      setBusy(false); input.value = "";
    }
  }
  return <div className="stack"><label>{busy ? "Uploading…" : "Add a file"}<input type="file" disabled={busy} onChange={(e) => send(e.currentTarget)} /><small>Up to 50 MB</small></label><Message result={result} /></div>;
}
