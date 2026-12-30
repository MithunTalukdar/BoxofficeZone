export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

// Images inside emails must load from a public address. In production that is the site itself; when the
// app runs on a local/private address (dev) the mail would otherwise point at a server nobody can reach and
// every logo would show as a broken image, so fall back to the live site's copy of the same public file.
export function getEmailAssetBase(): string {
  const site = getSiteUrl();
  return /^https?:\/\/(localhost|127\.|0\.0\.0\.0|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(site) ? "https://boxofficezone.com" : site;
}
