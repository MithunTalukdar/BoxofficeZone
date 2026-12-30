// Lets any page trigger the Navbar's sign-up/login modal without prop
// drilling or a new context — same window-event convention already used for
// SUPPORT_TICKETS_UPDATED_EVENT (see src/lib/support-tickets-client.ts).
export const OPEN_AUTH_MODAL_EVENT = "open-auth-modal";

export type OpenAuthModalDetail = { mode: "login" | "signup"; role?: "creator" | "organizer" };

export function openAuthModal(detail: OpenAuthModalDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<OpenAuthModalDetail>(OPEN_AUTH_MODAL_EVENT, { detail }));
}
