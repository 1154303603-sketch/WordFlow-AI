import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { put, get, sql } from "./db.js";
import { providers, generate, LearningError } from "./ai.js";
const port = Number(process.env.PORT || 4173),
  host = process.env.HOST || "127.0.0.1";
const media = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".html": "text/html; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
};
export async function handle(req, res) {
  let json = (o, status = 200) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(o));
  };
  try {
    const u = new URL(req.url, "http://localhost"),
      path = u.pathname;
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; img-src 'self' data:; frame-ancestors 'none'",
    );
    if (path.startsWith("/api/")) {
      if (
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json" ||
        (req.headers.origin &&
          new URL(req.headers.origin).host !== req.headers.host)
      )
        return json({ error: "请求来源错误" }, 403);
      let chunks = [],
        size = 0;
      for await (const c of req) {
        size += c.length;
        if (size > 16000000) throw Error();
        chunks.push(c);
      }
      let b = JSON.parse(Buffer.concat(chunks).toString());
      if (path === "/api/sync") {
        if (!/^[a-f0-9]{32}$/.test(b.device) || !Array.isArray(b.events))
          throw Error();
        if (b.words) {
          if (
            !Array.isArray(b.words) ||
            b.words.some((w) => !w.word || !w.cn || !w.id)
          )
            throw Error();
          await put("libraries", b.device, b.words);
        }
        for (let e of b.events) {
          if (!/^[a-f0-9]{32}$/.test(e.id) || !Number.isFinite(e.time))
            throw Error();
          await put("events", b.device + ":" + e.id, e);
        }
        return json({ ok: true });
      }
      if (path === "/api/restore") {
        if (!/^[a-f0-9]{32}$/.test(b.device)) throw Error();
        return json({
          words: await get("libraries", b.device),
          events: (
            await sql(
              "SELECT data FROM events WHERE id LIKE $1",
              b.device + ":%",
            )
          ).map((x) => JSON.parse(x.data)),
        });
      }
      if (path === "/api/providers") {
        const admin =
          req.desktop === true
            ? true
            : process.env.ADMIN_TOKEN
              ? b.token === process.env.ADMIN_TOKEN
              : ["127.0.0.1", "::1"].includes(req.socket.remoteAddress) &&
                /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host);
        if (b.config && !admin)
          return json({ error: "请在服务器本机配置或填写管理员令牌" }, 403);
        let a = await providers(b.config);
        return json(admin ? a : a.map(({ name, model }) => ({ name, model })));
      }
      if (path === "/api/generate") {
        try { return json(await generate(b)); }
        catch (e) {
          return json({ error: e instanceof LearningError ? e.message :
            e.name === "TimeoutError" ? "生成超时，请缩短内容或增加模型超时秒数" :
            "无法读取模型回复，请检查网络、服务地址和接口格式" }, 502);
        }
      }
      if (path === "/api/score") {
        if (!process.env.SCORE_URL)
          return json(
            { error: "未配置声学评分服务，无法分析发音。可在本地回听。" },
            503,
          );
        let r = await fetch(process.env.SCORE_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(b),
          signal: AbortSignal.timeout(30000),
        });
        if (!r.ok) throw Error();
        let a = await r.json();
        if (
          !["accuracy", "completeness", "stress", "fluency"].every(
            (k) => Number.isFinite(a[k]) && a[k] >= 0 && a[k] <= 100,
          ) ||
          typeof a.feedback !== "string"
        )
          throw Error();
        return json(a);
      }
      return json({}, 404);
    }
    if (path === "/tts" && process.env.TTS_URL) {
      let text = u.searchParams.get("text"),
        lang = u.searchParams.get("lang");
      if (!text || text.length > 1000) throw Error();
      let r = await fetch(process.env.TTS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang }),
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok || !r.headers.get("content-type")?.startsWith("audio/"))
        throw Error();
      res.setHeader("Content-Type", r.headers.get("content-type"));
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    let file = path === "/" ? "/index.html" : path;
    if (
      !/^\/(assets\/|audio\/)?[\w.-]+$/.test(file) ||
      !media[extname(file)] ||
      file.includes("..")
    )
      throw Error();
    let buf = await readFile(
      resolve(
        file.startsWith("/audio/")
          ? process.env.AUDIO_ROOT || "data"
          : process.env.WEB_ROOT || "frontend/dist",
        "." + file,
      ),
    );
    res.setHeader("Content-Type", media[extname(file)]);
    res.end(buf);
  } catch {
    json(
      { error: "请求失败，请检查模型配置、网络、数据格式或服务状态" },
      pathIsApi(req) ? 502 : 404,
    );
  }
}
function pathIsApi(req) {
  return req.url.startsWith("/api/");
}
