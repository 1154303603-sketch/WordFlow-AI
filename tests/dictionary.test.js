import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { seed, defaults, selectWords } from "../frontend/src/model.ts";
import {
  catalog,
  banks,
  materials,
  curriculum,
  book,
  standardBook,
  migratePlan,
  expand,
  compact,
  matchRows,
  planFor,
  ipa,
} from "../frontend/src/catalog.ts";

test("all catalog rows match the SQLite snapshot and have unique ids", () => {
  const db = new DatabaseSync("data/dictionaries/wordflow-gk.sqlite", {
    readOnly: true,
  });
  assert.equal(
    db.prepare("PRAGMA integrity_check").get().integrity_check,
    "ok",
  );
  const rows = db.prepare("SELECT * FROM vocabulary ORDER BY rowid").all();
  assert.equal(rows.length, 3674);
  assert.equal(new Set(catalog.map((w) => w.id)).size, rows.length);
  assert.equal(catalog.filter((w) => !ipa(w)).length, 33);
  catalog.forEach((w, i) => {
    assert.deepEqual(
      [w.word, w.pos, w.cn, w.phonetic],
      [rows[i].word, rows[i].pos, rows[i].cn, rows[i].phonetic],
    );
    assert.match(w.cn, /[一-龥]/);
    assert(!w.category.includes("高频"));
  });
  db.close();
});
test("group sizes, meaningful cloze exercises and source separation", () => {
  let units = new Set(catalog.map((w) => w.volume + w.unit));
  assert.equal(units.size, 123);
  let total = 0;
  for (const key of units) {
    const w = catalog.find((w) => w.volume + w.unit === key);
    const a = selectWords(catalog, planFor(w, defaults));
    assert(a.length > 0 && a.length <= 30);
    total += a.length;
  }
  assert.equal(total, 3674);
  assert(
    selectWords(catalog, planFor(catalog[0], defaults)).every((w) =>
      new RegExp("\\b" + w.word + "\\b", "i").test(w.example),
    ),
  );
});
test("upgrade, edits, deletion, old plans and local storage remain stable", () => {
  const old = [...seed, { ...seed[0], id: "custom", word: "personal" }];
  let all = expand(old);
  assert.deepEqual(selectWords(all, defaults), old);
  assert.equal(all.length, 7212);
  const edited = { ...catalog[20], unit: "My unit", cn: "编辑过" };
  all = all
    .filter((w) => w.id !== catalog[1].id)
    .map((w) => (w.id === edited.id ? edited : w));
  const saved = JSON.stringify(compact(all));
  assert(saved.length < 15000);
  const restored = expand(JSON.parse(saved));
  assert.equal(restored.length, all.length);
  assert.equal(
    restored.findIndex((w) => w.id === edited.id),
    all.findIndex((w) => w.id === edited.id),
  );
  assert.equal(restored.filter((w) => w.id === edited.id).length, 1);
  assert.equal(restored.find((w) => w.id === edited.id).cn, "编辑过");
  assert(!restored.find((w) => w.id === catalog[1].id));
  assert.equal(restored.find((w) => w.id === "custom").word, "personal");
});
test("exact match outranks prefix, filters combine with mistakes", () => {
  let a = matchRows(catalog, "  ACT ", {}, false, []);
  assert.equal(a[0].word, "act");
  assert(a[1].word.startsWith("act"));
  assert.equal(
    matchRows(catalog, "行动", { volume: "基础词汇" }, true, [a[0].id])[0].word,
    "act",
  );
});

test("course levels match the source snapshot", () => {
  const db = new DatabaseSync("data/dictionaries/wordflow-standard.sqlite", {
    readOnly: true,
  });
  const rows = db.prepare("select * from standard order by rowid").all();
  assert.equal(rows.length, 3099);
  assert.deepEqual(
    [0, 1, 2].map((k) => rows.filter((x) => x.level === k).length),
    [1600, 502, 997],
  );
  rows.forEach((r, i) => {
    assert.equal(r.headword, curriculum[i].headword);
    assert.equal(r.cn, curriculum[i].cn);
    assert.match(r.cn, /[一-龥]/);
  });
  db.close();
});
test("all mixed groups cover each word once with diverse initials", () => {
  assert.equal(new Set(banks.map((x) => x.id)).size, 6773);
  for (const name of [book, standardBook]) {
    const items = banks.filter((x) => x.book === name);
    const seen = new Set();
    for (const unit of new Set(items.map((x) => x.volume + x.unit))) {
      const first = items.find((x) => x.volume + x.unit === unit);
      const list = selectWords(banks, planFor(first, defaults));
      assert(list.length <= 30 && list.length >= 29);
      assert(new Set(list.map((w) => w.word[0].toLowerCase())).size >= 12);
      list.forEach((w) => seen.add(w.id));
    }
    assert.equal(seen.size, items.length);
    assert(
      items
        .slice(0, 30)
        .every(
          (x) =>
            x.example && x.example.toLowerCase().includes(x.word.toLowerCase()),
        ),
    );
  }
  const p = migratePlan({
    ...defaults,
    book: "高中词汇 · ECDICT",
    grade: "高中通用",
    volume: "基础词汇",
    unit: "第 01 组",
  });
  assert.equal(selectWords(banks, p)[0].word, "why");
});

test("phrases, examples, schwa and textbook groups", () => {
  const all = expand(seed);
  assert.equal(all.length, 7211);assert.equal(ipa(materials.find(w=>w.word==="teenager")),"/ˈtiːneɪdʒə/");
  assert.equal(new Set(materials.map((x) => x.volume)).size, 7);
  assert.equal(new Set(materials.map((x) => x.volume + x.unit)).size, 36);
  assert.equal(new Set(all.map((x) => x.id)).size, all.length);
  for (let w of all) {
    assert(w.phrase?.toLowerCase().includes(w.word.toLowerCase()), w.word);
    assert(w.example?.toLowerCase().includes(w.word.toLowerCase()), w.word);
    assert(ipa(w) && !/[\\^әє]/.test(ipa(w)), w.word);
  }
  assert.equal(ipa(all.find((w) => w.word === "sunburnt")), "/ˈsʌnbɜːnt/");
  assert.equal(ipa(all.find((w) => w.word === "about")), "/əˈbaʊt/");
});

