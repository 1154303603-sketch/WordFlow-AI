import { build } from "vite";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
await build({ root: "frontend" });
let path = "frontend/dist/sw.js";
writeFileSync(
  path,
  readFileSync(path, "utf8")
    .replace("BUILD_HASH", String(Date.now()))
    .replace(
      "PRECACHE",
      JSON.stringify([
        "/",
        "/index.html",
        "/icon.svg",
        "/dawn.svg",
        "/manifest.webmanifest",
        ...readdirSync("frontend/dist/assets").map((x) => "/assets/" + x),
      ]),
    ),
);
