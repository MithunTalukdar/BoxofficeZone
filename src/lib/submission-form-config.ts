// The organizer's own extra questions asked of the CREATOR at submission
// time — a separate system from the judge-facing JudgingForm
// (src/lib/judging-form-defaults.ts). Deliberately its own, small type
// module rather than importing from ticket-form-config.ts: shaped the same
// as a ticket's custom questions, but kept independent so a change to one
// form system never ripples into the other.

export type SubmissionQuestionType = "text" | "paragraph" | "yes_no" | "dropdown" | "checkbox";

export type SubmissionCustomQuestion = {
  id: string;
  type: SubmissionQuestionType;
  label: string;
  options: string[];
  required: boolean;
};

// Question id -> answer. A checkbox answer joins its selected options with
// "||", same convention as the ticket custom form.
export type SubmissionFormAnswers = Record<string, string>;

export function missingRequiredSubmissionAnswers(
  questions: SubmissionCustomQuestion[],
  answers: SubmissionFormAnswers,
): boolean {
  return questions.some((q) => q.required && !(answers[q.id] ?? "").trim());
}

// What actually gets persisted on Submission.submissionFormAnswers — a
// snapshot of each question's label/type alongside its answer, taken at
// submit time, so a later edit to the festival's SubmissionForm never
// rewrites what was actually asked/answered on an already-submitted entry.
export type SubmissionFormAnswerSnapshot = {
  id: string;
  label: string;
  type: SubmissionQuestionType;
  answer: string;
};

export function snapshotSubmissionFormAnswers(
  questions: SubmissionCustomQuestion[],
  answers: SubmissionFormAnswers,
): SubmissionFormAnswerSnapshot[] {
  return questions
    .filter((q) => (answers[q.id] ?? "").trim())
    .map((q) => ({ id: q.id, label: q.label || "Untitled question", type: q.type, answer: answers[q.id] }));
}
