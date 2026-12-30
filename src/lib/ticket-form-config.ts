export type CustomQuestionType = "text" | "paragraph" | "yes_no" | "dropdown" | "checkbox";

export type CustomQuestion = {
  id: string;
  type: CustomQuestionType;
  label: string;
  options: string[];
  required: boolean;
};

// A standard field can be left off the checkout form entirely, shown but
// optional, or shown and blocking "Continue" until answered.
export type FieldState = "disabled" | "optional" | "required";

export type TicketFormConfig = {
  collectFrom: "buyer" | "creator" | "both";
  enabledFields: {
    phone?: FieldState;
    address?: FieldState;
    gender?: FieldState;
    dateOfBirth?: FieldState;
  };
  customQuestions: CustomQuestion[];
};

// Ticket types that predate this feature (checkoutFormConfig: null) keep
// today's always-visible optional phone field; everything else defaults to
// disabled, matching the wizard's own default toggle state for new configs.
export const DEFAULT_FORM_CONFIG: TicketFormConfig = {
  collectFrom: "buyer",
  enabledFields: { phone: "optional" },
  customQuestions: [],
};

export function isFieldVisible(state: FieldState | undefined): boolean {
  return state === "optional" || state === "required";
}

export function hasAnyFormFields(config: TicketFormConfig | null | undefined): boolean {
  if (!config) return false;
  const { address, gender, dateOfBirth } = config.enabledFields;
  return isFieldVisible(address) || isFieldVisible(gender) || isFieldVisible(dateOfBirth) || config.customQuestions.length > 0;
}

export type CustomAnswers = {
  address?: string;
  gender?: string;
  dateOfBirth?: string;
  custom?: Record<string, string>;
};

// `phone` is checked separately since it's collected via its own field
// outside the DynamicFormFields/CustomAnswers plumbing (StepDetails already
// has a dedicated phone input+state, not routed through custom answers).
export function missingRequiredAnswers(
  config: TicketFormConfig | null | undefined,
  answers: CustomAnswers,
  phone?: string,
): boolean {
  if (!config) return false;
  const ef = config.enabledFields;
  if (ef.address === "required" && !(answers.address ?? "").trim()) return true;
  if (ef.gender === "required" && !(answers.gender ?? "").trim()) return true;
  if (ef.dateOfBirth === "required" && !(answers.dateOfBirth ?? "").trim()) return true;
  if (ef.phone === "required" && !(phone ?? "").trim()) return true;
  const custom = answers.custom ?? {};
  return config.customQuestions.some((q) => q.required && !(custom[q.id] ?? "").trim());
}
