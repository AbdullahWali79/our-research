export const STAGE_GROUPS = [
  { label: "Planning", stages: { topic: "Topic selection", literature: "Literature review", proposal: "Proposal" } },
  { label: "Research", stages: { data_collection: "Data collection", analysis: "Data analysis" } },
  { label: "Writing", stages: { draft: "Draft", review: "In review", draft_revision: "Draft revision", proofreading: "Proofreading", final_draft: "Final draft" } },
  { label: "Journal", stages: { submitted: "Submitted", peer_review: "Peer review", minor_revision: "Minor revision", major_revision: "Major revision", resubmitted: "Resubmitted" } },
  { label: "Closed", stages: { accepted: "Accepted", published: "Published", on_hold: "On hold", rejected: "Rejected", cancelled: "Cancelled" } },
] as const;

export const STAGES: Record<string, string> = Object.assign({}, ...STAGE_GROUPS.map((g) => g.stages));
export const DONE = ["accepted", "published", "rejected", "cancelled"];
/** The journal has it, so silence is normal and does not count as stuck. */
export const WITH_JOURNAL = ["submitted", "peer_review", "resubmitted"];
export const STUCK_AFTER = 7;

/** What can happen to a submission, and the stage the project moves to. After a rejection or withdrawal it is ready for the next journal. */
export const SUBMISSION_EVENTS: Record<string, { label: string; stage: string }> = {
  minor_revision: { label: "Minor revision", stage: "minor_revision" },
  major_revision: { label: "Major revision", stage: "major_revision" },
  accepted: { label: "Accepted", stage: "accepted" },
  rejected: { label: "Rejected", stage: "final_draft" },
  withdrawn: { label: "Withdrawn", stage: "final_draft" },
  resubmitted: { label: "Revision sent back", stage: "resubmitted" },
};
/** Events allowed from each open status; any other status is final. */
export const NEXT_EVENTS: Record<string, string[]> = {
  under_review: ["minor_revision", "major_revision", "accepted", "rejected", "withdrawn"],
  minor_revision: ["resubmitted", "rejected", "withdrawn"],
  major_revision: ["resubmitted", "rejected", "withdrawn"],
};
export const stageGroup = (stage: string) => STAGE_GROUPS.find((g) => stage in g.stages)?.label ?? "Planning";
