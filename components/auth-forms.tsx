"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { authClient } from "./auth-client";

type Outcome = { error?: { message?: string; code?: string } | null };
/** The client throws some errors and returns others; treat both the same way. */
const call = async (request: Promise<unknown>): Promise<Outcome> => {
  try { return { error: (await request as Outcome | undefined)?.error }; } catch (e) { return { error: e as Error }; }
};
const text = (e: { message?: string } | null | undefined) => e?.message ?? "Something went wrong. Try again.";

function useSubmit() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false); // buttons wait for the script, so a form is never sent natively
  useEffect(() => setReady(true), []);
  const submit = (fn: (data: (k: string) => string) => Promise<string | void>) => async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true); setError("");
    try { const problem = await fn((k) => String(form.get(k) ?? "").trim()); if (problem) setError(problem); }
    catch (err) { setError(text(err as Error)); }
    finally { setBusy(false); }
  };
  return { busy, ready, submit, error: error && <p role="alert" className="msg bad">{error}</p> };
}
const go = (path: string) => window.location.assign(path);
const verifyPath = (email: string) => `/auth/verify-email?email=${encodeURIComponent(email)}`;
const sendCode = (email: string): Promise<Outcome> => call(authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" }));

const Email = ({ value }: { value?: string }) => <label>Email<input name="email" type="email" autoComplete="email" required defaultValue={value} /></label>;
function Password({ label = "Password", name = "password", fresh }: { label?: string; name?: string; fresh?: boolean }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="secret">
        <input id={id} name={name} type={shown ? "text" : "password"} required minLength={fresh ? 8 : undefined} maxLength={128} autoComplete={fresh ? "new-password" : "current-password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <button type="button" aria-label={`${shown ? "Hide" : "Show"} ${label.toLowerCase()}`} onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>
      </div>
      {fresh && <small className="soft" style={{ fontWeight: 400 }}>At least 8 characters</small>}
    </div>
  );
}
const Code = () => <label>Code from the email<input name="code" inputMode="numeric" autoComplete="one-time-code" required /></label>;

export function SignIn() {
  const { busy, ready, submit, error } = useSubmit();
  return (
    <form method="post" className="stack" onSubmit={submit(async (v) => {
      const email = v("email").toLowerCase();
      const { error } = await call(authClient.signIn.email({ email, password: v("password") }));
      if (!error) return go("/dashboard");
      if (/verif/i.test(`${error.code} ${error.message}`)) { await sendCode(email); return go(verifyPath(email)); }
      return text(error);
    })}>
      <Email /><Password />{error}
      <div className="row"><button className="btn" disabled={busy || !ready}>{busy ? "Signing in…" : "Sign in"}</button><Link href="/auth/forgot-password">Set or reset password</Link></div>
    </form>
  );
}

export function SignUp() {
  const { busy, ready, submit, error } = useSubmit();
  return (
    <form method="post" className="stack" onSubmit={submit(async (v) => {
      const email = v("email").toLowerCase();
      const { error } = await call(authClient.signUp.email({ email, name: v("name"), password: v("password") }));
      if (error) return text(error);
      await sendCode(email);
      go(verifyPath(email));
    })}>
      <label>Full name<input name="name" autoComplete="name" required maxLength={100} /></label>
      <Email /><Password fresh />{error}
      <div><button className="btn" disabled={busy || !ready}>{busy ? "Sending…" : "Send request"}</button></div>
    </form>
  );
}

export function VerifyEmail() {
  const email = useSearchParams().get("email") ?? "";
  const { busy, ready, submit, error } = useSubmit();
  const [note, setNote] = useState("");
  return (
    <form method="post" className="stack" onSubmit={submit(async (v) => {
      const { error } = await call(authClient.emailOtp.verifyEmail({ email: v("email").toLowerCase(), otp: v("code") }));
      if (error) return text(error);
      go("/dashboard");
    })}>
      <Email value={email} /><Code />{error}{note && <p role="status" className="msg">{note}</p>}
      <div className="row">
        <button className="btn" disabled={busy || !ready}>{busy ? "Checking…" : "Verify email"}</button>
        <button type="button" className="btn plain" disabled={!ready} onClick={async (e) => {
          const to = new FormData(e.currentTarget.form!).get("email");
          const { error } = await sendCode(String(to).toLowerCase());
          setNote(error ? text(error) : "A new code was sent.");
        }}>Send a new code</button>
      </div>
    </form>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const { busy, ready, submit, error } = useSubmit();
  if (!email) return (
    <form method="post" key="ask" className="stack" onSubmit={submit(async (v) => {
      const to = v("email").toLowerCase();
      const { error } = await call(authClient.forgetPassword.emailOtp({ email: to }));
      if (error) return text(error);
      setEmail(to);
    })}><Email />{error}<div><button className="btn" disabled={busy || !ready}>{busy ? "Sending…" : "Email me a code"}</button></div></form>
  );
  return (
    <form method="post" key="set" className="stack" onSubmit={submit(async (v) => {
      const { error } = await call(authClient.emailOtp.resetPassword({ email, otp: v("code"), password: v("password") }));
      if (error) return text(error);
      const signedIn = await call(authClient.signIn.email({ email, password: v("password") }));
      go(signedIn.error ? "/auth/sign-in" : "/dashboard");
    })}>
      <p className="msg">If {email} has a login, a code is on its way. Check spam too.</p>
      <Code /><Password label="New password" fresh />{error}
      <div><button className="btn" disabled={busy || !ready}>{busy ? "Saving…" : "Save password"}</button></div>
    </form>
  );
}

export function ChangePassword() {
  const { busy, ready, submit, error } = useSubmit();
  const [done, setDone] = useState(false);
  return (
    <form method="post" className="stack" onSubmit={submit(async (v) => {
      setDone(false);
      const { error } = await call(authClient.changePassword({ currentPassword: v("current"), newPassword: v("password"), revokeOtherSessions: true }));
      if (error) return text(error);
      setDone(true);
    })}>
      <Password label="Current password" name="current" />
      <Password label="New password" fresh />{error}{done && <p role="status" className="msg">Password changed. Other devices were signed out.</p>}
      <div><button className="btn" disabled={busy || !ready}>{busy ? "Saving…" : "Change password"}</button></div>
    </form>
  );
}
