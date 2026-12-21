import test from "node:test";
import assert from "node:assert/strict";
import {
  validate,
  seed,
  defaults,
  selectWords,
  modes,
  sequence,
  valid,
} from "../frontend/src/model.ts";
import { history, intervals, stats } from "../frontend/src/history.ts";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "wf-"));
delete process.env.DATABASE_URL;
test("validate library and prevent duplicate or unsourced frequency", () => {
  assert.equal(validate(seed, []).length, 12);
  assert.throws(() => validate(seed, seed));
  assert.throws(() => validate([{ ...seed[0], category: "高考高频词" }], []));
});
test("reading plans and modes", () => {
  assert.equal(
    selectWords(seed, { ...defaults, start: 2, count: 3 })[0].word,
    "volunteer",
  );
  assert.deepEqual(
    modes.map((mode) => sequence({ ...defaults, mode }).length),
    [3, 4, 2, 1, 1, 4],
  );
  assert.throws(() => valid({ ...defaults, repeat: 0 }));
  assert.throws(() => valid({ ...defaults, mode: modes[5], steps: "x" }));
});
test("interval schedule and reset", () => {
  let days = intervals("0,1,3,7,14,30"),
    time = Date.now(),
    e = { time, wid: "a", kind: "单词听写", ok: true };
  assert.throws(() => intervals("0,3,2"));
  assert(history([e], days).get("a").due > time);
  let events = [e, { ...e, ok: false }];
  assert.equal(history(events, days).get("a").level, 0);
  assert.equal(stats(events).accuracy, "50%");
});
test("provider encryption and constrained output", async () => {
  const { providers, generate, fields } = await import("../backend/ai.js");
  const { get } = await import("../backend/db.js");
  let config = {
    name: "mock",
    key: "dummy-test-only",
    url: "https://example.invalid/v1",
    model: "test",
    temp: 0,
    max: 100,
    timeout: 3,
  };
  let a = await providers(config);
  assert(!JSON.stringify(a).includes(config.key));
  assert(!JSON.stringify(await get("providers", "mock")).includes(config.key));
  let old = global.fetch;
  try {
    let body = Object.fromEntries(fields.map((k) => [k, "ok"]));
    global.fetch = async (url, options) => {
      assert.equal(url, config.url + "/chat/completions");
      assert.equal(options.headers.Authorization, "Bearer " + config.key);
      return Response.json({
        choices: [{ message: { content: JSON.stringify(body) } }],
      });
    };
    let req = { provider: "mock", task: "语法讲解", input: "example" };
    assert.deepEqual(await generate(req), body);
    req.input = JSON.stringify({内容:"affect 和 effect",年级:"高三"});
    req.task = "单词辨析";
    body = {例句:["Rain affects traffic.", "The effect was clear."], 待核验:null};
    assert.equal((await generate(req)).例句, body.例句.join("\n"));
    req.task = "句子分析";
    body = {主语:"Rain",谓语:"affects",宾语:"traffic"};
    assert.deepEqual(await generate(req), body);
    body = {};
    await assert.rejects(generate(req));
  } finally {
    global.fetch = old;
  }
});
