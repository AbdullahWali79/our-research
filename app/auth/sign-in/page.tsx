import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignIn } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Sign in" };
export default function Page() {
  return (
    <div className="door">
      <h1>Sign in</h1>
      <p className="soft">Our Research Group keeps every paper's stage, deadline and current holder in one place.</p>
      <div className="sheet"><Suspense><SignIn /></Suspense></div>
      <p style={{ marginTop: 18 }}>New here? <Link href="/auth/sign-up">Ask to join</Link></p>
    </div>
  );
}
