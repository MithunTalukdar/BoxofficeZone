export const JUDGING_FORM_PROJECT_TYPES: Record<string, string[]> = {
  "Film / Video": ["Originality & Creativity", "Direction", "Writing / Screenplay", "Cinematography", "Performances", "Production Value", "Pacing & Structure", "Sound & Music"],
  "Documentary": ["Research & Accuracy", "Storytelling", "Cinematography", "Interview Quality", "Editing & Pacing", "Sound Design", "Impact & Relevance"],
  "Animation": ["Visual Style", "Animation Quality", "Storytelling", "Character Design", "Sound & Music", "Originality", "Technical Execution"],
  "Short Film": ["Concept & Originality", "Direction", "Performances", "Cinematography", "Editing", "Sound Design", "Emotional Impact"],
  "Screenplay": ["Concept & Premise", "Structure & Pacing", "Character Development", "Dialogue", "Originality", "Marketability"],
};

export const JUDGING_FORM_DEFAULT_PROJECT_TYPE = "Film / Video";

// Seed criteria for a real, admin-managed project type (see ProjectTypeOption)
// that has no entry in JUDGING_FORM_PROJECT_TYPES above — e.g. a newly added
// type like "Podcast". Generic enough to apply to any submission type.
export const GENERIC_DEFAULT_CRITERIA: string[] = [
  "Originality & Creativity",
  "Craft & Execution",
  "Storytelling / Concept",
  "Production Quality",
  "Overall Impact",
];

export type JudgingFormCustomQuestion = {
  id: string;
  question: string;
  type: "text" | "paragraph" | "checkbox" | "dropdown" | "yesno";
  options?: string[];
  required?: boolean;
};
