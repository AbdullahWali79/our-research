"use client";
import ErrorPage from "./error";
import "./globals.css";

/** For failures outside every page, such as a response that was cut off. It replaces the whole document. */
export default function GlobalError({ error }: { error: unknown }) {
  return <html lang="en"><head><title>This page did not load</title></head><body><ErrorPage error={error} /></body></html>;
}
