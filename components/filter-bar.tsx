import Form from "next/form";
import Link from "next/link";
import type { Project } from "@/lib/projects";
import { projectPeople, type ProjectFilter } from "@/lib/filters";
import { STAGE_GROUPS } from "@/lib/stages";

type Option = [value: string, label: string];
type Select = { name: string; label: string; any: string; value: string; options?: Option[]; groups?: { label: string; options: Option[] }[] };

/** Search and dropdowns that filter through the page address, so a filtered list can be bookmarked and survives live refreshes. */
export function FilterBar({ action, search, hint, selects, keep = {}, clearHref }: {
  action: string; search: string; hint: string; selects: Select[]; keep?: Record<string, string>; clearHref: string;
}) {
  const active = !!search || selects.some((s) => s.value);
  return (
    // The key resets the fields when the address changes, for example after Clear or the browser's Back button.
    <Form key={JSON.stringify([search, ...selects.map((s) => s.value)])} action={action} className="filters" role="search">
      {Object.entries(keep).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />)}
      <label className="wide">Search<input type="search" name="q" defaultValue={search} placeholder={hint} maxLength={100} /></label>
      {selects.map((s) => (
        <label key={s.name}>{s.label}<select name={s.name} defaultValue={s.value}>
          <option value="">{s.any}</option>
          {s.options?.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          {s.groups?.map((g) => <optgroup key={g.label} label={g.label}>{g.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</optgroup>)}
        </select></label>
      ))}
      <div className="row"><button className="btn">Filter</button>{active && <Link href={clearHref}>Clear</Link>}</div>
    </Form>
  );
}

/** The project filter bar; the people offered are only those on projects the viewer can already see. */
export function ProjectFilterBar({ projects, filter, keep, clearHref = "/projects" }: { projects: Project[]; filter: ProjectFilter; keep?: Record<string, string>; clearHref?: string }) {
  const { holders, admins } = projectPeople(projects);
  return <FilterBar action="/projects" search={filter.q} hint="Title, description or person" keep={keep} clearHref={clearHref} selects={[
    { name: "stage", label: "Stage", any: "Any stage", value: filter.stage, groups: STAGE_GROUPS.map((g) => ({ label: g.label, options: Object.entries(g.stages) })) },
    { name: "holder", label: "With", any: "Anyone", value: filter.holder, options: holders },
    { name: "admin", label: "Admin", any: "Any admin", value: filter.admin, options: admins },
  ]} />;
}
