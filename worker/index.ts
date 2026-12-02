interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ALLOW_ANY_SLUG?: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

async function visitor(req: Request, slug: string) {
  const ip = req.headers.get("cf-connecting-ip") ?? "local";
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${ip}|${slug}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function postExists(env: Env, req: Request, slug: string) {
  const res = await env.ASSETS.fetch(new URL(`/blog/${slug}/`, req.url), { method: "HEAD" });
  return res.ok;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const m = new URL(req.url).pathname.match(/^\/api\/likes\/([a-z0-9-]{1,120})\/?$/);
    if (!m) return json({ error: "not found" }, 404);
    if (!["GET", "POST", "DELETE"].includes(req.method)) return json({ error: "method" }, 405);
    const slug = m[1];
    if (!env.ALLOW_ANY_SLUG && !(await postExists(env, req, slug))) return json({ error: "not found" }, 404);
    const who = await visitor(req, slug);

    if (req.method === "POST") {
      const r = await env.DB.prepare("INSERT OR IGNORE INTO seen (slug, who) VALUES (?, ?)").bind(slug, who).run();
      if (r.meta.changes > 0)
        await env.DB.prepare("INSERT INTO likes (slug, n) VALUES (?, 1) ON CONFLICT(slug) DO UPDATE SET n = n + 1")
          .bind(slug)
          .run();
    }
    if (req.method === "DELETE") {
      const r = await env.DB.prepare("DELETE FROM seen WHERE slug = ? AND who = ?").bind(slug, who).run();
      if (r.meta.changes > 0)
        await env.DB.prepare("UPDATE likes SET n = MAX(n - 1, 0) WHERE slug = ?").bind(slug).run();
    }
    const [count, mine] = await env.DB.batch([
      env.DB.prepare("SELECT n FROM likes WHERE slug = ?").bind(slug),
      env.DB.prepare("SELECT 1 FROM seen WHERE slug = ? AND who = ?").bind(slug, who),
    ]);
    return json({ n: (count.results[0] as { n: number } | undefined)?.n ?? 0, liked: mine.results.length > 0 });
  },
};
