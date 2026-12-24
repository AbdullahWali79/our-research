import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import Link from "next/link";
import { Progress } from "@/components/progress";
import { siteUrl } from "@/lib/site";
import { publicStats } from "@/lib/stats";
import css from "./landing.module.css";

// Reads the database for the live figures, so never prerender it during the build.
export const dynamic = "force-dynamic";

const font = Manrope({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--manrope" });
const COMPANY = "https://weconnectinnovativesolutions.com";
const EMAIL = "contact@weconnectinnovativesolutions.com";
const SCHOLAR = "https://scholar.google.com/citations?user=gWzLbngAAAAJ&hl=en";
const title = "Research and Consultancy Group | We Connect Innovative Solutions";
const description = "The research group of We Connect Innovative Solutions, led by Dr Hammad Habib. See how many projects are at each stage, live.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()), title: { absolute: title }, description, robots: { index: true, follow: true },
  openGraph: { title, description, type: "website", url: "/", images: [{ url: "/brand/og.jpg", width: 1200, height: 630, alt: "We Connect Innovative Solutions logo" }] },
};

export default async function Landing() {
  // The page must still open, and quickly, when the database does not answer; the browser then keeps asking.
  const stats = await Promise.race([
    publicStats().catch((e) => { console.error("[stats]", e); return null; }),
    new Promise<null>((done) => setTimeout(done, 4000, null)),
  ]);
  return (
    <div className={`${css.page} ${font.variable}`}>
      <header className={css.wrap}><div className={css.bar}>
        <Link href="/" className={css.brand}>
          <img src="/brand/mark.webp" alt="" width={192} height={126} />
          <span><b>We Connect</b> Research and Consultancy Group</span>
        </Link>
        <nav aria-label="Main"><a href="#progress">Live progress</a><a href="#lead">Group lead</a><a href="#contact">Contact</a></nav>
        <Link href="/dashboard" prefetch={false} className={css.signIn}>Sign in</Link>
      </div></header>
      <main>
        <section className={`${css.wrap} ${css.hero}`}>
          <div>
            <h1>From first question to published paper</h1>
            <p>We are the Research and Consultancy Group of We Connect Innovative Solutions. Every project here moves through the same five stages, and you can follow the count at each one live.</p>
            <div className={css.actions}><a href="#progress" className={css.primary}>See live progress</a><a href="#contact" className={css.secondary}>Contact the group</a></div>
          </div>
          <img src="/brand/logo-3d-1220.webp" srcSet="/brand/logo-3d-640.webp 640w, /brand/logo-3d-1220.webp 1220w" sizes="(max-width: 860px) 92vw, 600px"
            width={1220} height={915} alt="We Connect logo: the letters W and C joined by connected nodes" fetchPriority="high" />
        </section>
        <section id="progress" className={css.live}><div className={css.wrap}><Progress initial={stats} /></div></section>
        <section id="lead" className={`${css.wrap} ${css.lead}`}>
          <div>
            <p className={css.role}>Group lead</p>
            <h2>Dr Hammad Habib</h2>
            <p className={css.post}>Founder and CEO, We Connect Innovative Solutions</p>
            <a href={SCHOLAR} target="_blank" rel="noreferrer" className={css.primary}>View Google Scholar profile</a>
          </div>
          <div>
            <h3>Research areas</h3>
            <ul>{["Fiber optic sensors", "Optical chemical sensors", "Photonics", "Optics"].map((a) => <li key={a}>{a}</li>)}</ul>
          </div>
        </section>
        <section id="contact" className={css.contact}><div className={css.wrap}>
          <div><h2>Bring us your research question</h2><p>Write to us about a study, a paper or a consultancy need.</p></div>
          <a href={`mailto:${EMAIL}`} className={css.primary}>Email the group</a>
        </div></section>
      </main>
      <footer className={`${css.wrap} ${css.foot}`}>
        <span>We Connect Innovative Solutions Pvt. Ltd.</span>
        <span><a href={COMPANY}>Company website</a><a href={`mailto:${EMAIL}`}>{EMAIL}</a></span>
      </footer>
    </div>
  );
}
