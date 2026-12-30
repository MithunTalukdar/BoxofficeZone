export function openFeedbackModal() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("open-feedback-modal"));
}
