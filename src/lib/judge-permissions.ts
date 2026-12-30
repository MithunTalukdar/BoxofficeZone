export type JudgePermissions = {
  canChangeSelectionStatus: boolean;
  canChangeSubmissionStatus: boolean;
  canAddNotes: boolean;
  canDownloadProject: boolean;
  canViewProject: boolean;
};

export const JUDGE_PERMISSION_KEYS: (keyof JudgePermissions)[] = [
  "canChangeSelectionStatus",
  "canChangeSubmissionStatus",
  "canAddNotes",
  "canDownloadProject",
  "canViewProject",
];

export const JUDGE_PERMISSION_LABELS: Record<keyof JudgePermissions, { label: string; desc: string }> = {
  canChangeSelectionStatus: { label: "Change Selection Status", desc: "Mark submissions Selected, Winner, Not Selected, etc." },
  canChangeSubmissionStatus: { label: "Change Submission Status", desc: "Mark submissions In Consideration, Disqualified, Withdrawn." },
  canAddNotes: { label: "Add Notes / Feedback", desc: "Leave written comments and feedback on a submission." },
  canDownloadProject: { label: "Download Project", desc: "Download the submitted project file." },
  canViewProject: { label: "View Project", desc: "View the submitted project, synopsis, and cover image." },
};

export const NONE_JUDGE_PERMISSIONS: JudgePermissions = {
  canChangeSelectionStatus: false,
  canChangeSubmissionStatus: false,
  canAddNotes: false,
  canDownloadProject: false,
  canViewProject: false,
};

export type JudgePermissionPreset = { name: string; permissions: JudgePermissions };

export const JUDGE_PERMISSION_PRESETS: JudgePermissionPreset[] = [
  {
    name: "Standard Reviewer",
    permissions: { canChangeSelectionStatus: false, canChangeSubmissionStatus: false, canAddNotes: true, canDownloadProject: false, canViewProject: true },
  },
  {
    name: "Senior Judge",
    permissions: { canChangeSelectionStatus: true, canChangeSubmissionStatus: false, canAddNotes: true, canDownloadProject: true, canViewProject: true },
  },
  {
    name: "Jury Chair",
    permissions: { canChangeSelectionStatus: true, canChangeSubmissionStatus: true, canAddNotes: true, canDownloadProject: true, canViewProject: true },
  },
  {
    name: "Screener (View Only)",
    permissions: { canChangeSelectionStatus: false, canChangeSubmissionStatus: false, canAddNotes: false, canDownloadProject: false, canViewProject: true },
  },
];

export const CUSTOM_JUDGE_PERMISSION_PRESET = "Custom";

export const DEFAULT_JUDGE_PERMISSION_PRESET = JUDGE_PERMISSION_PRESETS[0].name;

export function isJudgePermissions(value: unknown): value is JudgePermissions {
  if (!value || typeof value !== "object") return false;
  return JUDGE_PERMISSION_KEYS.every((key) => typeof (value as Record<string, unknown>)[key] === "boolean");
}

export function normalizeJudgePermissions(input: unknown): JudgePermissions {
  const defaults = JUDGE_PERMISSION_PRESETS[0].permissions;
  const result = { ...defaults };
  if (input && typeof input === "object") {
    for (const key of JUDGE_PERMISSION_KEYS) {
      const value = (input as Record<string, unknown>)[key];
      if (typeof value === "boolean") result[key] = value;
    }
  }
  return result;
}

// Given a full set of permissions, find the matching preset name, or "Custom"
// if it doesn't match any preset exactly.
export function matchJudgePermissionPreset(permissions: JudgePermissions): string {
  for (const preset of JUDGE_PERMISSION_PRESETS) {
    if (JUDGE_PERMISSION_KEYS.every((key) => preset.permissions[key] === permissions[key])) return preset.name;
  }
  return CUSTOM_JUDGE_PERMISSION_PRESET;
}
