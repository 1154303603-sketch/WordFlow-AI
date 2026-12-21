import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import http from "node:http";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "wf-test-"));
const { handle } = await import("../backend/handler.js");
const server = http.createServer(handle);
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    hasTouch: true,
    locale: "zh-CN",
  });
  let p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (e) => {
    console.log(e);
    errors.push(e.message);
  });
  p.setDefaultTimeout(5500);
  const button = (name) => p.getByRole("button", { name, exact: true });
  const tap = async (name) => button(name).first().tap();
  await p.goto("http://127.0.0.1:" + server.address().port + "/");
  await button("开始早读").waitFor();
  await p.screenshot({ path: "tests/home.png" });
  await p.route("**/api/providers", route => route.fulfill({json:[{name:"mock"}]}));
  await p.route("**/api/generate", route => {
    const request = route.request().postDataJSON();
    const content = JSON.parse(request.input);
    return route.fulfill({json:{例句:[request.task,content.内容,content.年级].join(" / ")}});
  });
  await tap("AI 学习");
  await p.getByPlaceholder("目标单词、完整句子或学习要求").fill("affect 和 effect");
  await p.getByLabel("学习任务").selectOption("单词辨析");
  await p.getByLabel("难度").selectOption("高三");
  await tap("生成单词辨析");
  await p.locator("pre").first().waitFor();
  assert.equal(await p.locator("pre").first().innerText(),"单词辨析 / affect 和 effect / 高三");
  await p.unroute("**/api/providers");
  await p.unroute("**/api/generate");
  await tap("首页");
  await tap("教材单元");
  await p.getByLabel("册别").selectOption("必修一");
  await p.getByLabel("单元").selectOption({ index: 1 });
  await p.getByRole("button", { name: /开始早读 ·/ }).tap();
  await p.locator(".stage .example").waitFor();
  assert.match(await p.locator(".stage .phrase").innerText(), /teenager/i);
  await p.screenshot({ path: "tests/stage.png" });
  await tap("退出");
  await tap("首页");
  await tap("高考词汇");
  await button("why").waitFor();
  await tap("下一组");
  await p
    .getByText(/第 02 组/)
    .first()
    .waitFor();
  await tap("高中课标词汇");
  await button("visitor").waitFor();
  await tap("早读");
  await p.getByLabel("册别").selectOption("选择性必修");
  await p.getByLabel("册别").selectOption("必修");
  await tap("首页");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  for (let [width, height] of [
    [1920, 1080],
    [3840, 2160],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await tap("开始早读");
    await p.locator(".stage").waitFor();
    await p.keyboard.press("Space");
    await p.keyboard.press("ArrowRight");
    await p.getByRole("heading", { name: "entrance", exact: true }).waitFor();
    console.log(
      width,
      await p.evaluate(() => [
        document.body.scrollWidth,
        document.body.scrollHeight,
      ]),
    );
    await tap("退出");
  }
  await p.setViewportSize({ width: 1440, height: 960 });
  for (let a of ["早读", "词库", "AI 学习", "语法", "学习报告", "设置", "首页"])
    await tap(a);
  await ctx.setOffline(true);
  await p.reload();
  await tap("词库");
  await p.getByLabel("搜索英文、释义、搭配或笔记").fill("sunburnt");
  await tap("sunburnt");
  await p
    .getByText(/通用音标.*sʌnbɜːnt/)
    .first()
    .waitFor();
  await tap("关闭");
  await tap("清空筛选");
  await tap("＋ 添加单词");
  await p.getByLabel("英文", { exact: true }).fill("journey");
  await p.getByLabel("中文", { exact: true }).fill("旅程");
  await tap("保存词条");
  await p.reload();
  await tap("词库");
  await p.getByLabel("搜索英文、释义、搭配或笔记").fill("journey");
  await button("journey").first().waitFor();
  await tap("首页");
  await tap("单词听写");
  await p.getByLabel("抽取数量").fill("1");
  await tap("开始练习");
  await p.locator("form input").fill("wrong");
  await tap("检查拼写");
  await button("导出报告").waitFor();
  await tap("关闭");
  await tap("开始早读");
  await p.keyboard.press("ArrowRight");
  await tap("退出");
  await ctx.setOffline(false);
  await tap("设置");
  await p.getByText("词库和学习记录已同步至当前服务器").waitFor();
  await tap("词库");
  await button("错词本 · 1").waitFor();
  await tap("下一页");
  await tap("上一页");
  await p.getByLabel("搜索英文、释义、搭配或笔记").fill(" ABANDON ");
  assert.equal(await p.locator(".word button").first().innerText(), "abandon");
  await p.locator(".unit-link").first().tap();
  await tap("开始早读 · 30 词");
  await p
    .getByRole("heading", { name: "abandon", exact: true })
    .or(p.locator(".stage h1"))
    .first()
    .waitFor();
  assert.notEqual(await p.locator(".stage h1").innerText(), "abandon");
  await tap("退出");
  await tap("AI 学习");
  await tap("使用当前早读词汇");
  assert.equal(
    (await p.locator("textarea").inputValue()).split(", ").length,
    30,
  );
  await tap("生成语境短文");
  await p.getByText("请先在设置中配置 AI 模型").waitFor();
  await tap("语法");
  await p.getByLabel("语法答案").fill("who");
  await p.getByLabel("语法答案").press("Enter");
  await p.getByText(/^正确/).waitFor();
  await tap("下一知识点");
  await tap("学习报告");
  await tap("近一月");
  await ctx.setOffline(true);
  await p.reload();
  await tap("词库");
  await p.getByLabel("搜索英文、释义、搭配或笔记").fill("ability");
  await tap("ability");
  await p.getByRole("dialog").getByText("能力，才干").waitFor();
  await tap("关闭");
  await tap("高考词汇");
  await tap("本组早读 →");
  await tap("开始早读 · 30 词");
  await p.keyboard.press("ArrowRight");
  await p.getByRole("heading", { name: "fifth", exact: true }).waitFor();
  await tap("退出");
  await tap("首页");
  await tap("开始复习");
  await tap("开始练习");
  await tap("揭示答案并自评");
  await tap("已掌握");
  await button("导出报告").waitFor();
  await tap("关闭");
  await tap("遮挡记忆");
  await p.getByLabel("题型").selectOption("例句填空");
  await tap("开始练习");
  assert.match(await p.locator("[role=dialog] h1").innerText(), /_____/);
  await tap("关闭");
  await tap("词库");
  await p.getByLabel("搜索英文、释义、搭配或笔记").fill("ability");
  await p.locator(".word").first().getByText("编辑").tap();
  await p.getByLabel("中文", { exact: true }).fill("能力，才能");
  await tap("保存词条");
  await p.reload();
  await tap("词库");
  await p.getByLabel("搜索英文、释义、搭配或笔记").fill("ability");
  await p
    .locator(".word")
    .first()
    .getByText(/能力，才能/)
    .waitFor();
  assert.deepEqual(errors, []);
  console.log("Edge smoke passed");
} finally {
  server.close();
  await browser.close();
}
