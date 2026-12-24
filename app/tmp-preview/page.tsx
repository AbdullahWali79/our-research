import Link from "next/link";
import { Dashboard } from "@/components/dashboard";
const T = ["Wavelength correction and measurand identifiability in sparse fibre Bragg grating spectral calibration", "When does squeezed light help a plasmonic biosensor", "IOP"];
const N = 17, now = new Date();
export default function Page() {
  const projects = Array.from({ length: N }, (_, i) => ({ id: `p${i}`, title: `${T[i % 3]} ${i}`, description: "", url: null, deadline: "2026-12-20", stage: ["topic", "draft_revision", "peer_review", "analysis"][i % 4], admin_id: i % 2 ? "a" : "b", holder_id: i % 3 ? "a" : "b", admin_name: "Dr Hammad Habib", holder_name: "Dr Hammad Habib", days_left: i - 4, updated_at: now, quiet_days: 0, handover_from: i % 3 ? null : "x", shared: i % 2 === 0, shared_by: "Dr Hammad Habib", shared_at: now, task: "" }));
  const activity = Array.from({ length: 8 }, (_, i) => ({ id: `a${i}`, project_id: "p", title: T[i % 3], name: "Super Admin", summary: "moved it from Topic selection to Draft revision and handed it over to Dr Hammad Habib", created_at: now }));
  const tasks = Array.from({ length: 12 }, (_, i) => ({ project_id: `p${i}`, title: T[0], member_id: "m", name: "Dr Hammad Habib", task: "Data analysis and all of the figures for section four", task_deadline: "2026-12-28", days_left: 4 }));
  return <><header className="top"><div><span className="name">Our Research Group</span>{["Dashboard", "Projects", "History", "People", "Alerts (5)"].map((x) => <a key={x} href="#">{x}</a>)}<span className="push" /><a href="#">Super Admin</a><button className="btn">Sign out</button></div></header>
    <main><div className="dash"><div className="head"><h1>Dashboard</h1><form role="search"><input type="search" placeholder="Search projects or people" /></form><a className="btn">Start a project</a></div>
      <div className="msg todo"><div className="cut">To accept: <a href="#">{T[0]}</a></div><Link href="/tmp-preview/two">2 requests to join</Link></div>
      <Dashboard projects={projects} activity={activity} tasks={tasks} holder={{ id: "b", name: "Super Admin", role: "superadmin" }} people={Array.from({ length: 14 }, (_, i) => ({ id: i > 1 ? `m${i}` : i ? "a" : "b", name: `Member ${i}`, href: `/people/${i}` }))} /></div></main></>;
}
