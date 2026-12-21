import fs from "node:fs";
import Papa from "papaparse";
import { DatabaseSync } from "node:sqlite";
const read = (p) => fs.readFileSync(p, "utf8");
const path = "data/dictionaries/standard-headwords.json";
if (process.argv.includes("--extract")) {
  const pdf = await import(
    "../.npmtool/extract/node_modules/pdfjs-dist/legacy/build/pdf.mjs"
  );
  const doc = await pdf.getDocument(".npmtool/standard2.pdf").promise;
  const fields = [];
  for (let n = 76; n <= 132; n++) {
    const page = await doc.getPage(n);
    for (const x of (await page.getTextContent()).items)
      if (x.str?.trim() && x.transform[5] > 65) fields.push(x.str.trim());
  }
  const raw = fields.slice(fields.indexOf("a.m."), fields.indexOf("zoo") + 1);
  const result = [];
  for (let i = 0; i < raw.length; i++) {
    let name = raw[i];
    if (/^[A-Z]$/.test(name) && !(name === "I" && raw[i - 1] === "I")) continue;
    if (name === "o" && raw[i + 1] === "’") {
      name = "o'clock";
      i += 2;
    }
    let level = name.endsWith("**") ? 2 : name.endsWith("*") ? 1 : 0;
    result.push([name.replace(/\*+$/, "").trim(), level]);
  }
  if (result.length !== 3099) throw Error("check appendix");
  fs.writeFileSync(path, JSON.stringify(result));
}
const heads = JSON.parse(read(path));
const entries = new Map(
  JSON.parse(read("frontend/src/gk.json")).map(([word, pos, cn, ipa]) => [
    word.toLowerCase(),
    [pos, cn, ipa],
  ]),
);
const names = heads.map(([name]) => name.split(/ [（(]|\/|=/)[0]);
const need = new Set(names.map((x) => x.toLowerCase()));
for (const line of read(".npmtool/ecdict/package/assets/ecdict.csv").split(
  /\r?\n/,
)) {
  const k = line.slice(0, line.indexOf(",")).toLowerCase();
  if (!need.has(k) || entries.has(k)) continue;
  const [w, ipa, , tr] = Papa.parse(line, { delimiter: "," }).data[0];
  const s = tr
    ?.split(/\\[rn]/)
    .map((x) => x.trim())
    .find((x) => /^[a-z]+\./.test(x));
  if (!s) continue;
  const pos = s.match(/^[a-z]+\./)[0],
    cn = s
      .slice(pos.length)
      .trim()
      .replace(/\[.*$/, "")
      .split(/[,，;；、]\s*/)
      .slice(0, 3)
      .join("，");
  if (/[一-龥]/.test(cn))
    entries.set(k, [
      pos === "a." ? "adj." : pos,
      cn,
      ipa
        ? "/" +
          ipa.replaceAll("ә", "ə").replaceAll("'", "ˈ").replaceAll(":", "ː") +
          "/"
        : "",
    ]);
}
const manual = {
  independent: "adj.|独立的，自主的",
  despite: "prep.|尽管",
  concentrate: "v.|集中注意力，专心",
  annual: "adj.|每年的，年度的",
  march: "v.|行进，行军",
  external: "adj.|外部的，外来的",
  personality: "n.|个性，人格",
  twin: "n.|双胞胎之一",
  "per cent": "n.|百分之",
  apologise: "v.|道歉",
  "a.m.": "abbr.|上午",
  AI: "n.|人工智能",
  app: "n.|应用程序",
  café: "n.|咖啡馆",
  CE: "abbr.|公元",
  BCE: "abbr.|公元前",
  "due to": "prep.|由于",
  "ice cream": "n.|冰淇淋",
  laptop: "n.|笔记本电脑",
  "mobile phone": "n.|手机",
  Mr: "n.|先生",
  Mrs: "n.|夫人",
  Ms: "n.|女士",
  online: "adj.|在线的",
  "ought to": "aux.|应该",
  PE: "n.|体育课",
  "p.m.": "abbr.|下午",
  china: "n.|瓷器",
  China: "n.|中国",
  Miss: "n.|小姐，女士",
  miss: "v.|错过，想念",
  humorous: "adj.|幽默的",
  must: "aux.|必须",
  could: "aux.|能够，可以",
  "Wi-Fi": "n.|无线网络",
  us: "pron.|我们（宾格）",
  email: "n.|电子邮件",
  blog: "n.|博客",
  drone: "n.|无人机",
  tablet: "n.|平板电脑，药片",
  campus: "n.|校园",
  confused: "adj.|困惑的",
  economic: "adj.|经济的",
  responsible: "adj.|负责的",
  absolutely: "adv.|完全地，绝对地",
  according: "adv.|按照，根据",
};
let absent = [];
let rows = heads.map(([head, level], i) => {
  let word = names[i] === "humourous" ? "humorous" : names[i],
    value = entries.get(word.toLowerCase());
  if (manual[word]) value = [...manual[word].split("|"), value?.[2] || ""];
  if (!value) {
    absent.push(word);
    return null;
  }
  return [word, level, head, ...value];
});
if (absent.length) {
  console.log("missing", absent);
  process.exit(1);
}
console.log(
  [0, 1, 2].map((level) => rows.filter((r) => r[1] === level).length),
);
fs.writeFileSync("frontend/src/standard.json", JSON.stringify(rows));
const db = new DatabaseSync("data/dictionaries/wordflow-standard.sqlite");
db.exec(
  "BEGIN; CREATE TABLE IF NOT EXISTS standard(word TEXT PRIMARY KEY,level INTEGER,headword TEXT,pos TEXT,cn TEXT,phonetic TEXT);DELETE FROM standard;",
);
const stmt = db.prepare("INSERT INTO standard VALUES(?,?,?,?,?,?)");
for (const row of rows) stmt.run(...row);
db.exec("COMMIT");
db.close();
