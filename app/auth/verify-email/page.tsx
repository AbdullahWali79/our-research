import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { VerifyEmail } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Verify your email" };
export default function Page() {
  return (
    <div className="door">
      <h1>Verify your email</h1>
      <p className="soft">Enter the code we sent. It may be in your spam folder.</p>
      <div className="sheet"><Suspense><VerifyEmail /></Suspense></div>
      <p style={{ marginTop: 18 }}><Link href="/auth/sign-in">Back to sign in</Link></p>
    </div>
  );
}
