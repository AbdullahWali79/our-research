"use client";
import { createRealtimeClient, type SealedLiveQuery } from "@neon/realtime/client";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import { useRouter } from "next/navigation";
import { Component, useCallback, useEffect, useRef, useState } from "react";
import type { LiveRow } from "@/lib/live";

export function LiveRoot({ url, children }: { url: string; children: React.ReactNode }) {
  const [client] = useState(() => createRealtimeClient({ url }));
  return <RealtimeProvider client={client}>{children}</RealtimeProvider>;
}

const fingerprint = (rows: readonly LiveRow[]) => rows.map((r) => `${r.id} ${r.version}`).sort().join();

const Stopped = () => <p className="msg bad small">Live updates stopped. Reload the page to see new changes.</p>;

type LiveProps = { sealed: SealedLiveQuery<LiveRow>; rows: LiveRow[]; scope: string; memberId: string };
/** Live updates are an extra: when they fail, the page itself must stay. */
export class Live extends Component<LiveProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <Stopped /> : <Subscription {...this.props} />; }
}

/** Subscribes to a sealed query and re-renders the page from the server whenever its rows change. */
function Subscription({ sealed, rows, scope, memberId }: LiveProps) {
  const router = useRouter();
  const [first] = useState(sealed);
  const refreshQuery = useCallback(async () => {
    const res = await fetch("/api/live", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scope, memberId }) });
    if (res.status === 401) window.location.assign("/dashboard"); // signed out, deactivated or another account
    if (!res.ok) throw new Error("Could not renew live updates");
    return (await res.json()) as SealedLiveQuery<LiveRow>;
  }, [scope, memberId]);
  const { data, status } = useLiveQuery(first, { refreshQuery });
  const seen = useRef(fingerprint(rows)) /* what the first render was based on */;
  const signature = data === undefined ? null : fingerprint(data);
  useEffect(() => {
    if (signature === null || seen.current === signature) return;
    seen.current = signature;
    router.refresh();
  }, [signature, router]);
  return status === "error" ? <Stopped /> : <span hidden data-live={scope.length === 36 ? "project" : scope} data-status={status} />;
}
