import { createInterface } from "node:readline";
import { handle } from "./backend/handler.js";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
process.env.WEB_ROOT = join(process.cwd(), "ui");
const dir = join(process.env.DATA_DIR, "audio-cache");
await mkdir(dir, { recursive: true });
const lines = createInterface({ input: process.stdin });
lines.on("line", async (line) => {
  const [id, method, url, payload] = line.split(" ");
  const send = (code, type, data) =>
    process.stdout.write(
      [
        id,
        code,
        type.split(";")[0],
        Buffer.from(data || "").toString("base64"),
      ].join(" ") + "\n",
    );
  try {
    const file =
      url.startsWith("/tts?") &&
      join(dir, createHash("sha256").update(url).digest("hex"));
    if (file)
      try {
        const { mime, bytes } = JSON.parse(await readFile(file, "utf8"));
        return send(200, mime, Buffer.from(bytes, "base64"));
      } catch {}
    let code = 200,
      h = {},
      body;
    await handle(
      {
        desktop: true,
        url,
        method,
        headers: { "content-type": "application/json" },
        async *[Symbol.asyncIterator]() {
          yield Buffer.from(payload, "base64");
        },
      },
      {
        writeHead(c, headers) {
          code = c;
          Object.assign(h, headers);
        },
        setHeader(k, v) {
          h[k] = v;
        },
        end(d) {
          body = d;
        },
      },
    );
    let mime = h["Content-Type"] || "application/octet-stream";
    if (file && code === 200)
      await writeFile(
        file,
        JSON.stringify({ mime, bytes: body.toString("base64") }),
      );
    send(code, mime, body);
  } catch {
    send(500, "application/json", "{}");
  }
});
