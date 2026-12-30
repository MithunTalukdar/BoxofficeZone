// Student pricing and the institute-ID rule, shared by the public festival page, the submit flow and
// the servers so they can never disagree.
//
//  - A category can be "Student Project Only" (only student creators may submit), and/or carry a Student
//    rate (per deadline, falling back to the category's own Student Fee).
//  - Anyone submitting at the Student rate must attach a picture of their institute ID card, which goes to
//    the organizer (who can reject the submission) and is visible to admins.

type CategoryFees = { studentOnly?: boolean | null; standardFee?: string | null; studentFee?: string | null };
type DeadlineFees = { standardFee?: string | null; studentFee?: string | null } | null | undefined;

/**
 * The Student fee for a deadline as the organizer entered it ("" when it is a free student rate), or null
 * when students can't submit at a student rate here. A Student Project Only category with no Student fee
 * charges the standard rate rather than silently becoming free.
 */
export function effectiveStudentFee(cat: CategoryFees, override?: DeadlineFees): string | null {
  const own = (override?.studentFee || cat.studentFee || "").trim();
  if (own) return own;
  if (cat.studentOnly) return (override?.standardFee || cat.standardFee || "").trim();
  return null;
}

/** Why this submission isn't allowed on student grounds, or null when it is. */
export function studentEligibilityError(cat: CategoryFees, override: DeadlineFees, asStudent: boolean): string | null {
  if (cat.studentOnly && !asStudent) {
    return "This category is only open to student creators. Choose the Student rate and attach your institute ID card.";
  }
  if (asStudent && effectiveStudentFee(cat, override) === null) {
    return "Student pricing isn't offered for this category.";
  }
  return null;
}

export const STUDENT_ID_MAX_MB = 3;
const STUDENT_ID_RE = /^data:image\/(png|jpe?g|webp);base64,/i;

/** Why the attached institute ID image is unusable, or null when it is fine. Accepts a base64 data URL. */
export function checkStudentIdImage(data: string | null | undefined): string | null {
  if (!data) return "Attach a picture of your institute ID card to submit as a student.";
  if (!STUDENT_ID_RE.test(data)) return "The institute ID must be a PNG, JPG or WEBP image.";
  const bytes = Math.floor(((data.length - data.indexOf(",") - 1) * 3) / 4);
  if (bytes < 1024) return "That institute ID image looks empty. Please attach a clear picture.";
  if (bytes > STUDENT_ID_MAX_MB * 1024 * 1024) return `The institute ID image must be under ${STUDENT_ID_MAX_MB} MB.`;
  return null;
}
