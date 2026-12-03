export const priorities = ["P0", "P1", "P2", "P3"] as const;
export const statuses = ["Backlog", "Planned", "In progress", "Awaiting verification", "Completed", "Blocked", "Deferred"] as const;

export type RoadmapItem = {
  id: string; seed_key: string | null; title: string; description: string; reason: string; criteria: string;
  area: string; notes: string; evidence: string; github_url: string;
  priority: typeof priorities[number]; status: typeof statuses[number];
  revision: number; archived: boolean; added_at: Date; updated_at: Date; completed_at: Date | null;
};

export function readRoadmapForm(form: FormData) {
  const field = (key: string, limit = 6000) => {
    const value = form.get(key);
    if (typeof value !== "string" || value.length > limit) throw new Error("Check the " + key + " field.");
    return value.trim();
  };
  const title = field("title", 240), area = field("area", 120);
  const priority = field("priority"), status = field("status");
  const description = field("description"), criteria = field("criteria"), reason = field("reason");
  const notes = field("notes"), evidence = field("evidence"), github = field("github_url", 500);
  if (!title || !area || !description || !reason || !criteria) throw new Error("Enter a title, product area, description, reason and completion criteria.");
  if (!priorities.some(p => p === priority) || !statuses.some(s => s === status)) throw new Error("Choose a listed priority and status.");
  if (github && !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/(issues|pull)\/[1-9]\d*\/?$/.test(github)) throw new Error("Enter a GitHub issue or pull request URL.");
  if (status === "Completed" && !evidence) throw new Error("Record what was verified before marking this item completed.");
  return [title, area, priority, status, description, reason, criteria, notes, github, evidence, form.get("archived") === "on"];
}
