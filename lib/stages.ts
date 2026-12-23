export const STAGE_GROUPS = [
  { label: "Planning", stages: { topic: "Topic selection", literature: "Literature review", proposal: "Proposal" } },
  { label: "Research", stages: { data_collection: "Data collection", analysis: "Data analysis" } },
  { label: "Writing", stages: { draft: "Draft", review: "In review", draft_revision: "Draft revision", proofreading: "Proofreading", final_draft: "Final draft" } },
  { label: "Journal", stages: { submitted: "Submitted", peer_review: "Peer review", minor_revision: "Minor revision", major_revision: "Major revision", resubmitted: "Resubmitted" } },
  { label: "Closed", stages: { accepted: "Accepted", published: "Published", on_hold: "On hold", rejected: "Rejected", cancelled: "Cancelled" } },
] as const;

export const STAGES: Record<string, string> = Object.assign({}, ...STAGE_GROUPS.map((g) => g.stages));
export const DONE = ["accepted", "published", "rejected", "cancelled"];
export const stageGroup = (stage: string) => STAGE_GROUPS.find((g) => stage in g.stages)?.label ?? "Planning";
