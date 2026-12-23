import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ForgotPassword } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Set your password" };
export default function Page() {
  return (
    <div className="door">
      <h1>Set your password</h1>
      <p className="soft">We email a code to confirm the address is yours.</p>
      <div className="sheet"><Suspense><ForgotPassword /></Suspense></div>
      <p style={{ marginTop: 18 }}><Link href="/auth/sign-in">Back to sign in</Link></p>
    </div>
  );
}
