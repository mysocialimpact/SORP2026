export async function sorpReviewRequest<T>(action: string, input: unknown = {}, query = "", chunk?: Blob): Promise<T> {
  const response = await fetch(`/api/charity-impact-workspace/?action=${encodeURIComponent(action)}${query}`, {
    method: "POST", credentials: "same-origin", cache: "no-store",
    headers: { "content-type": chunk ? "application/octet-stream" : "application/json" },
    body: chunk ?? JSON.stringify(input),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Please try again.");
  return data;
}
