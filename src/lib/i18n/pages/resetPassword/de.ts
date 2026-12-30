import type { Dict } from "./en";

const de: Dict = {
  meta: {
    title: "Passwort festlegen — BoxOfficeZone",
    description: "Legen Sie Ihr BoxOfficeZone-Kontopasswort fest oder setzen Sie es zurück.",
  },
  header: {
    titlePrefix: "Passwort",
    titleHighlight: "festlegen",
    subtitle: "Wählen Sie ein Passwort, um Ihr Konto abzusichern.",
  },
  invalidToken: {
    heading: "Dieser Link ist ungültig oder abgelaufen",
    body: "Links zum Zurücksetzen des Passworts laufen nach einer Stunde ab. Bitte fordern Sie über das Anmeldeformular einen neuen an.",
    button: "Zurück zur Startseite",
  },
  success: {
    heading: "Passwort festgelegt!",
    body: "Sie können sich nun mit Ihrem neuen Passwort über die Startseite anmelden.",
    button: "Zur Startseite",
  },
  form: {
    newPasswordLabel: "Neues Passwort",
    newPasswordPlaceholder: "Mindestens 8 Zeichen",
    confirmPasswordLabel: "Passwort bestätigen",
    confirmPasswordPlaceholder: "Passwort erneut eingeben",
    submit: "Passwort festlegen",
    submitting: "Passwort wird festgelegt…",
  },
  errors: {
    tooShort: "Das Passwort muss mindestens 8 Zeichen lang sein.",
    mismatch: "Die Passwörter stimmen nicht überein.",
    resetFailed: "Ihr Passwort konnte nicht festgelegt werden. Bitte fordern Sie einen neuen Link an.",
    unexpected: "Ein unerwarteter Fehler ist aufgetreten. Bitte versuchen Sie es erneut.",
  },
};

export default de;
