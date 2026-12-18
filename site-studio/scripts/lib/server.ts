import { existsSync, statSync } from "node:fs";
import { join, normalize, resolve, sep } from "node:path";

/**
 * Tiny static server for an exported site folder (Next.js `output: "export"`).
 * Resolves /about, /about/ and /about/index.html the way a static host would, and serves 404.html on misses.
 * Binds a free port. Call `.stop()` when done.
 */
export function serveStatic(root: string) {
  const base = resolve(root);
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch(req) {
      const url = new URL(req.url);
      let rel: string;
      try {
        rel = decodeURIComponent(url.pathname);
      } catch {
        return new Response("bad request", { status: 400 });
      }
      const target = normalize(join(base, rel));
      if (target !== base && !target.startsWith(base + sep)) return new Response("forbidden", { status: 403 });
      const candidates = [target, target + ".html", join(target, "index.html")];
      for (const c of candidates) {
        if (existsSync(c) && statSync(c).isFile()) return new Response(Bun.file(c));
      }
      const nf = join(base, "404.html");
      if (existsSync(nf)) return new Response(Bun.file(nf), { status: 404 });
      return new Response("not found", { status: 404 });
    },
  });
  return { url: `http://127.0.0.1:${server.port}`, stop: () => server.stop(true) };
}
