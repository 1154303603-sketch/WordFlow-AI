import { useState } from "react";
import { stats } from "./history";
import { Field } from "./ui";
import { Models } from "./ai";
import { intervals } from "./history";
import { api } from "./service";
export function Report({ events, words, map, due, practice }) {
  const [n, set] = useState(7),
    s = stats(events, n);
  const daily = new Map();
  for (const e of events) {
    if (e.done === false) continue;
    const key = new Date(e.time).toDateString();
    if (!daily.has(key)) daily.set(key, new Set());
    daily.get(key).add(e.wid);
  }
  const bars = Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - n + 1 + i);
    return {
      date: d.toLocaleDateString(),
      count: daily.get(d.toDateString())?.size || 0,
    };
  });
  return (
    <>
      <div className="row">
        <h1>学习报告</h1>
        <footer>
          {[1, 7, 30].map((x, i) => (
            <button
              key={x}
              className={n === x ? "active" : ""}
              onClick={() => set(x)}
            >
              {["今日", "近一周", "近一月"][i]}
            </button>
          ))}
        </footer>
      </div>
      <div className="grid">
        {Object.entries({
          学习单词: s.n,
          朗读时长: s.seconds + " 秒",
          智能复习: s.reviews,
          听写正确率: s.accuracy,
          错词数: s.errors,
          "当前掌握（连续正确 ≥ 3）": words.filter(
            (w) => map.get(w.id)?.level >= 3,
          ).length,
        }).map(([k, v]) => (
          <article key={k}>
            {k}
            <h1>{v}</h1>
          </article>
        ))}
      </div>
      <article>
        <h2>每日学习词数</h2>
        <div
          style={{
            height: 180,
            display: "flex",
            gap: 6,
            alignItems: "end",
            justifyContent: "space-evenly",
          }}
        >
          {bars.map((b) => (
            <div
              key={b.date}
              title={b.date}
              style={{ textAlign: "center", flex: 1, maxWidth: 80 }}
            >
              {b.count}
              <div
                style={{
                  height:
                    4 +
                    (115 * b.count) / Math.max(1, ...bars.map((x) => x.count)),
                  background: "#6786fa",
                  borderRadius: 7,
                }}
              />
              {b.date.split("/").pop()}
            </div>
          ))}
        </div>
      </article>
      <article>
        <div className="row">
          <h2>待复习 · {due.length}</h2>
          <button onClick={() => practice(5)}>开始复习</button>
        </div>
        {due.map((w) => w.word).join(" · ")}
        <p>单词 · 首次 / 最近学习 · 作答 · 错误 · 正确率 · 等级</p>
        {words
          .filter((w) => map.has(w.id))
          .map((w) => {
            let a = map.get(w.id);
            return (
              <div key={w.id}>
                {w.word}　{new Date(a.first).toLocaleDateString()} /{" "}
                {new Date(a.last).toLocaleDateString()}　{a.reviews} 次　错{" "}
                {a.mistakes}　
                {a.reviews
                  ? Math.round((a.correct / a.reviews) * 100) + "%"
                  : "—"}
                　Lv.{a.level}
              </div>
            );
          })}
      </article>
    </>
  );
}
export function Settings({ settings, update, status, words, restore, device }) {
  let [s, set] = useState(settings),
    [msg, say] = useState("");
  async function cache() {
    try {
      if (
        location.hostname !== "wordflow.local" &&
        !navigator.serviceWorker?.controller
      )
        throw Error("请在 localhost 或 HTTPS 下刷新后再试");
      let urls = words
        .flatMap((w) => [
          w.audioUS,
          w.audioUK,
          ...(s.tts
            ? [
                ["word", "en-US"],
                ["word", "en-GB"],
                ["cn", "zh-CN"],
                ["phrase", "en-US"],
                ["example", "en-US"],
                ["phrase", "en-GB"],
                ["example", "en-GB"],
              ].map(
                ([k, lang]) =>
                  w[k] && "/tts?" + new URLSearchParams({ text: w[k], lang }),
              )
            : []),
        ])
        .filter(Boolean);
      let i = 0;
      for (let u of new Set<string>(urls)) {
        let r = await fetch(u);
        if (!r.ok) throw Error("音频不可用 " + u);
        await r.blob();
        say("已加载 " + ++i + " 个音频");
      }
      if (!i) say("无音频路径，请安装本机离线语音包或导入音频");
    } catch (e) {
      say(e.message);
    }
  }
  return (
    <>
      <h1>设置</h1>
      <article>
        <h2>学习与离线</h2>
        <p>{status}</p>
        <div className="grid">
          <Field
            label="每日目标"
            type="number"
            v={s.goal}
            set={(goal) => set({ ...s, goal })}
          />
          <Field
            label="复习间隔（天）"
            v={s.days}
            set={(days) => set({ ...s, days })}
          />
        </div>
        <span>
          <input
            type="checkbox"
            checked={s.tts}
            onChange={() => set({ ...s, tts: !s.tts })}
          />
          使用服务器 TTS（将朗读文本发送到配置的服务）
        </span>
        <footer>
          <button
            className="primary"
            onClick={() => {
              try {
                intervals(s.days);
                if (!Number.isInteger(s.goal) || s.goal < 1)
                  throw Error("目标应为正整数");
                update(s);
                say("已保存");
              } catch (e) {
                say(e.message);
              }
            }}
          >
            保存设置
          </button>
          {location.hostname === "wordflow.local" && (
            <button
              onClick={() =>
                (window as any).chrome.webview.postMessage("audio")
              }
            >
              打开音频目录
            </button>
          )}
          <button onClick={cache}>缓存词库音频</button>
          <button
            onClick={async () => {
              if (confirm("用本设备上次同步的词库和记录覆盖当前本地数据？"))
                try {
                  restore(await api("restore", { device }));
                } catch (e) {
                  say(e.message);
                }
            }}
          >
            恢复同步备份
          </button>
        </footer>
        <p>{msg}</p>
      </article>
      <Models />
    </>
  );
}
