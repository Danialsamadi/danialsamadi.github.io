import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getCollection, type CollectionEntry } from "astro:content";
import { getSite, localize } from "@/i18n/utils";
import type { Lang } from "@/i18n/ui";

type Entry = CollectionEntry<"posts">;
export type Post = { id: string; lang: Lang; entry: Entry; body?: string; data: Entry["data"] & { date: Date } };

export async function getPosts(lang: Lang = "en"): Promise<Post[]> {
  const all = await getCollection("posts");
  const fa = new Map(all.filter((p) => p.id.startsWith("fa/")).map((p) => [p.id.slice(3), p]));
  return all
    .filter((p) => !p.id.startsWith("fa/") && (import.meta.env.DEV || !p.data.draft))
    .map((en) => {
      if (!en.data.date) throw new Error(`post ${en.id} has no date`);
      const tr = lang === "fa" ? fa.get(en.id) : undefined;
      const e = tr ?? en;
      return { id: en.id, lang: tr ? "fa" : "en", entry: e, body: e.body, data: { ...en.data, ...e.data, date: en.data.date, draft: en.data.draft } } as Post;
    })
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}
export const meta = (p: Post) => `${p.data.tags} · ${p.data.readingTime}`;
export const summary = (p: Post) =>
  p.data.summary ?? p.body?.split(/\n\n/)[0].replace(/[*_`#]/g, "").slice(0, 160) ?? p.data.title;
export const fmtDate = (d: Date, lang: string) =>
  new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-US", { dateStyle: "medium", timeZone: "UTC" }).format(d);

export const feed = (lang: Lang) => async (context: APIContext) => {
  const site = getSite(lang);
  return rss({
    title: lang === "fa" ? "دنی" : "Dani",
    description: site.pageCopy.blog.intro,
    site: context.site!,
    customData: `<language>${lang}</language>`,
    items: (await getPosts(lang)).map((p) => ({
      title: p.data.title,
      description: summary(p),
      pubDate: p.data.date,
      categories: p.data.tags.split(" · "),
      link: localize(`/blog/${p.id}/`, lang),
    })),
  });
};
