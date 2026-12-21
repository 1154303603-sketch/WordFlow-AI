// Run from project root with Node 24. No package scripts are executed.
import { createHash } from "node:crypto";
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  existsSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import Papa from "papaparse";
import { DatabaseSync } from "node:sqlite";
const archive = ".npmtool/ecd-npm.tgz",
  url = "https://registry.npmjs.org/ecdict/-/ecdict-0.0.4.tgz";
const hash = "2ac11461f52d947aa3809e848533473c3ff538ac36bb97c12077179cae91e321";
mkdirSync(".npmtool/ecdict", { recursive: true });
if (!existsSync(archive))
  execFileSync(process.platform === "win32" ? "curl.exe" : "curl", [
    "-fsSL",
    "--max-time",
    "180",
    url,
    "-o",
    archive,
  ]);
if (createHash("sha256").update(read(archive)).digest("hex") !== hash)
  throw Error("Unexpected archive hash");
execFileSync("tar", [
  "-xf",
  archive,
  "-C",
  ".npmtool/ecdict",
  "package/assets/ecdict.csv",
  "package/LICENSE",
]);
const rows = [],
  skip = [],
  seen = new Set();
const overrides = {
  independent: "adj. 独立的，自主的",
  despite: "prep. 尽管",
  concentrate: "v. 集中注意力，专心",
  annual: "adj. 每年的，年度的",
  march: "v. 行进，行军",
  external: "adj. 外部的，外来的",
  pass: "v. 通过，经过，传递",
  lead: "v. 带领，通向",
  hamburger: "n. 汉堡包",
  full: "adj. 满的，完整的",
  seem: "v. 似乎，好像",
  chain: "n. 链条，系列",
  lap: "n. 大腿面，一圈",
  notice: "n. 通知，告示",
  teenager: "n. 青少年",
  down: "adv. 向下",
  European: "adj. 欧洲的",
  can: "aux. 能，可以",
  give: "v. 给，提供",
  good: "adj. 好的，擅长的",
  apple: "n. 苹果",
  like: "v. 喜欢",
  live: "v. 居住，生活",
  may: "aux. 可能，可以",
  open: "v. 打开，开放",
  school: "n. 学校",
  well: "adv. 好，顺利地",
  want: "v. 想要，需要",
  will: "aux. 将，会",
  dip: "v. 浸，蘸，下降",
  thriller: "n. 惊险小说，惊悚片",
  DVD: "abbr. 数字光盘",
  bingo: "n. 宾果游戏",
  abroad: "adv. 在国外，到国外",
  abnormal: "adj. 异常的，不正常的",
  clock: "n. 时钟",
  drink: "v. 喝，饮用",
  act: "v. 行动，表演",
  China: "n. 中国",
  play: "v. 玩，演奏，扮演",
  look: "v. 看，看起来",
  run: "v. 跑，经营，运转",
  need: "v. 需要",
  help: "v. 帮助",
  watch: "v. 观看，注视",
  access: "n. 通道，使用权，机会",
  achieve: "v. 实现，达到",
  right: "adj. 正确的，右边的",
  separately: "adv. 分别地，单独地",
  a: "art. 一个，一种",
  AM: "v. 是（主语为 I 时）",
  download: "v. 下载",
  founding: "n. 创立，建立",
  internet: "n. 互联网",
  organiser: "n. 组织者，筹办者",
  skipping: "n. 跳绳，跳跃",
  vcd: "n. 视频光盘",
  TV: "n. 电视",
  mm: "abbr. 毫米",
  bored: "adj. 感到无聊的",
  furnished: "adj. 配有家具的",
  AIDS: "n. 艾滋病",
  Mr: "n. 先生",
  Ms: "n. 女士",
  firework: "n. 烟花，焰火",
  are: "v. 是（be 的现在时形式）",
  no: "adv. 不，否",
};
const replace = { AM: "am", dvd: "DVD", FAX: "fax", vcd: "VCD" };
const csv = read(".npmtool/ecdict/package/assets/ecdict.csv", "utf8");
let tagged = 0;
for (const line of csv.split(/\r?\n/)) {
  if (!/\bgk\b/.test(line)) continue;
  const parsed = Papa.parse(line, { delimiter: "," });
  if (parsed.errors.length) throw Error("Invalid CSV");
  const [original, ipa, , tr, , , , tags] = parsed.data[0];
  if (!tags?.split(/\s+/).includes("gk")) continue;
  tagged++;
  let word = replace[original] || original;
  if (["F", "cance", "no."].includes(word) || seen.has(word.toLowerCase())) {
    skip.push(word);
    continue;
  }
  let raw =
    overrides[word] ||
    overrides[original.replace(/\.$/, "")] ||
    tr
      .split(/\\[rn]/)
      .map((s) => s.trim())
      .find((s) => s && !s.startsWith("[")) ||
    "";
  let pos = raw.match(/^[a-z]+\./)?.[0] || "";
  let cn = raw
    .slice(pos.length)
    .replace(/\[[^\]]*\].*/, "")
    .replace(/[,，;；、]\s*/g, "，")
    .split("，")
    .slice(0, 3)
    .join("，")
    .trim()
    .replace(/[，。]+$/, "");
  if (!/[\u4e00-\u9fa5]/.test(cn)) {
    skip.push(word);
    continue;
  }
  if (pos === "a.") pos = "adj.";
  seen.add(word.toLowerCase());
  let phonetic = ipa
    ? "/" +
      ipa.replaceAll("ә", "ə").replaceAll("'", "ˈ").replaceAll(":", "ː") +
      "/"
    : "";
  rows.push([word, pos, cn, phonetic, tags.split(" ").includes("zk") ? 0 : 1]);
}
if (tagged !== 3677 || rows.length < 3600)
  throw Error("Unexpected data coverage");
write("frontend/src/gk.json", JSON.stringify(rows));
mkdirSync("data/dictionaries", { recursive: true });
const db = new DatabaseSync("data/dictionaries/wordflow-gk.sqlite");
db.exec(
  "BEGIN;CREATE TABLE IF NOT EXISTS vocabulary(word TEXT PRIMARY KEY COLLATE NOCASE,pos TEXT,cn TEXT,phonetic TEXT,level INTEGER);DELETE FROM vocabulary;",
);
const insert = db.prepare("INSERT INTO vocabulary VALUES (?,?,?,?,?)");
for (let row of rows) insert.run(...row);
db.exec("COMMIT");
if (db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
  throw Error("Database integrity");
db.close();
const report = {
  url,
  sha256: hash,
  tagged,
  included: rows.length,
  skip,
  missingIPA: rows.filter((r) => !r[3]).length,
  basic: rows.filter((r) => !r[4]).length,
};
write("docs/dictionary.json", JSON.stringify(report, null, 2));
console.log(report);
