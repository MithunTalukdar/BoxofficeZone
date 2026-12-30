// Resolves a FestivalEventDate's date + "timingFrom" string (either 24h
// "HH:MM" from <input type="time"> or "H AM/PM" from seeded/legacy data)
// into the actual moment the screening window opens.
export function combineDateTime(date: Date, timeStr?: string | null): Date {
  const d = new Date(date);
  if (!timeStr) return d;
  const t = timeStr.trim().toUpperCase();

  let m = t.match(/^(\d{1,2}):(\d{2})$/);
  if (m) {
    d.setHours(Number(m[1]), Number(m[2]), 0, 0);
    return d;
  }

  m = t.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/);
  if (m) {
    let h = Number(m[1]) % 12;
    if (m[3] === "PM") h += 12;
    d.setHours(h, Number(m[2] ?? 0), 0, 0);
    return d;
  }

  return d;
}
