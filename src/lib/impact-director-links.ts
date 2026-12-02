// Review files, authentication and checkout stay on the assessment engine's origin.
export function impactDirectorLink(path: string) {
  const url = new URL(path, "https://www.myimpactdirector.com");
  url.searchParams.set("from", "sorp2026");
  return url.href;
}
