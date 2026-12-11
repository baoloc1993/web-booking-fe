export function toEmbedUrl(url: string): string {
  try {
    const u = new URL(url);
    const id = u.searchParams.get("v") ?? u.pathname.split("/").pop() ?? "";
    const list = u.searchParams.get("list");
    const params = new URLSearchParams({ autoplay: "1", rel: "0" });
    if (list) params.set("list", list);
    return `https://www.youtube.com/embed/${id}?${params.toString()}`;
  } catch {
    return url;
  }
}
