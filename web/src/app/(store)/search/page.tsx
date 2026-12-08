import { redirect } from "next/navigation";

type Search = Record<string, string | string[] | undefined>;

/** Search now lives on the shop page. Old /search links keep working by landing there. */
export default async function SearchPage({ searchParams }: { searchParams: Promise<Search> }) {
  const v = (await searchParams).q;
  const q = (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 100);
  redirect(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
}
