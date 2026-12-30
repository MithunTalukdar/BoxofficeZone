const en = {
  meta: {
    title: "Set Your Password — BoxOfficeZone",
    description: "Set or reset your BoxOfficeZone account password.",
  },
  header: {
    titlePrefix: "Set Your",
    titleHighlight: "Password",
    subtitle: "Choose a password to finish securing your account.",
  },
  invalidToken: {
    heading: "This link is invalid or expired",
    body: "Password reset links expire after an hour. Please request a new one from the sign-in form.",
    button: "Back to Homepage",
  },
  success: {
    heading: "Password set!",
    body: "You can now sign in with your new password from the homepage.",
    button: "Go to Homepage",
  },
  form: {
    newPasswordLabel: "New Password",
    newPasswordPlaceholder: "At least 8 characters",
    confirmPasswordLabel: "Confirm Password",
    confirmPasswordPlaceholder: "Re-enter your password",
    submit: "Set Password",
    submitting: "Setting Password…",
  },
  errors: {
    tooShort: "Password must be at least 8 characters.",
    mismatch: "Passwords do not match.",
    resetFailed: "Couldn't set your password. Please request a new link.",
    unexpected: "An unexpected error occurred. Please try again.",
  },
};

export type Dict = typeof en;
export default en;
