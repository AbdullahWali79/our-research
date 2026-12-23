import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignUp } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Ask to join" };
export default function Page() {
  return (
    <div className="door">
      <h1>Ask to join</h1>
      <p className="soft">Verify your email, then an admin approves your request.</p>
      <div className="sheet"><Suspense><SignUp /></Suspense></div>
      <p style={{ marginTop: 18 }}><Link href="/auth/sign-in">Back to sign in</Link></p>
    </div>
  );
}
