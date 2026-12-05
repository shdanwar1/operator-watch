/** Only real browser push services may receive server-sent push requests. */
const PUSH_HOST_SUFFIXES = [
  "fcm.googleapis.com",
  "push.apple.com",
  "notify.windows.com",
  "push.services.mozilla.com",
];

export function isAllowedPushEndpoint(endpoint: string): boolean {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.port || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  return PUSH_HOST_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`));
}
