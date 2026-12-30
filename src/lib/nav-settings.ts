export type NavSettings = {
  showProjectsNavLink: boolean;
  showProjectsHomeSection: boolean;
  /** What the organizer navbar shows in the "Projects" slot. */
  organizerNavProjectsSlot: "festivals" | "projects";
};

export function normalizeOrganizerSlot(v: unknown): "festivals" | "projects" {
  return v === "projects" ? "projects" : "festivals";
}
