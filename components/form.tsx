"use client";
import { startTransition, useActionState, useEffect, useRef } from "react";
import type { Result } from "@/app/actions";

type Action = (prev: Result, data: FormData) => Promise<Result>;

export function Message({ result }: { result: Result }) {
  if (!result) return null;
  return (
    <div role={result.error ? "alert" : "status"} className={result.error ? "msg bad" : "msg"}>
      {result.error ?? result.ok}
      {result.login && (
        <div className="stack small" style={{ marginTop: 10, gap: 6 }}>
          <span>Email <code>{result.login.email}</code></span>
          <span>Temporary password <code>{result.login.password}</code></span>
          <span>{result.login.emailed ? "These details were emailed to them." : "Email is not set up, so send these yourself. The password is shown only once."}</span>
        </div>
      )}
    </div>
  );
}

/** Keeps what was typed when the server returns an error; clears on success when `reset` is set. */
export function Form({ action, submit, children, reset, plain }: { action: Action; submit: string; children?: React.ReactNode; reset?: boolean; plain?: boolean }) {
  const [result, run, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (reset && result?.ok) ref.current?.reset(); }, [result, reset]);
  return (
    <form ref={ref} className="stack" action={run} onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      startTransition(() => run(data));
    }}>
      {children}
      <div><button className={plain ? "btn plain" : "btn"} disabled={pending}>{pending ? "Working…" : submit}</button></div>
      <Message result={result} />
    </form>
  );
}

/** A row of buttons that each send one `change` value. */
export function Buttons({ action, options }: { action: Action; options: { change: string; label: string; plain?: boolean; confirm?: string }[] }) {
  const [result, run, pending] = useActionState(action, null);
  return (
    <form action={run} className="stack" style={{ gap: 8 }}>
      <div className="row">
        {options.map((o) => (
          <button key={o.change} name="change" value={o.change} disabled={pending} className={o.plain ? "btn sm plain" : "btn sm"}
            onClick={(e) => { if (o.confirm && !window.confirm(o.confirm)) e.preventDefault(); }}>{o.label}</button>
        ))}
      </div>
      <Message result={result} />
    </form>
  );
}
