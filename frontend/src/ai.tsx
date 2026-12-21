import { useState, useEffect } from "react";
import { Field } from "./ui";
import { api } from "./service";
import { unique } from "./model";
const tasks =
  "语境短文 例句生成 连词成句 单词辨析 AI作文 语法讲解 阅读理解含答案 关联分析 个性化复习建议 早读材料 句子分析".split(
    " ",
  );
const vendors = [
  "OpenAI",
  "DeepSeek",
  "通义千问",
  "智谱",
  "Moonshot",
  "Ollama",
  "其他兼容服务",
];
const blank = {
  name: "OpenAI",
  url: "",
  model: "",
  key: "",
  temp: 0.6,
  max: 2500,
  timeout: 60,
};
function useProviders() {
  const [a, set] = useState([]),
    [msg, say] = useState("");
  useEffect(() => {
    api("providers")
      .then(set)
      .catch(() => say("服务未连接，离线功能仍可用"));
  }, []);
  return { a, set, msg, say };
}
export function Models() {
  let { a, set, msg, say } = useProviders();
  let [p, edit] = useState(blank),
    [token, auth] = useState("");
  function provider(n) {
    edit({ ...blank, ...a.find((x) => x.name === n), name: n, key: "" });
  }
  async function save(test) {
    try {
      say("连接中…");
      set(await api("providers", { config: p, token }));
      edit({ ...p, key: "" });
      localStorage.provider = p.name;
      if (test)
        await api("generate", {
          provider: p.name,
          task: "例句生成",
          input: "school",
        });
      say(test ? "连接和格式检查通过" : "已保存为默认模型");
    } catch (e) {
      say(e.message);
    }
  }
  return (
    <article>
      <h2>AI 模型管理</h2>
      <p>
        兼容 OpenAI 聊天补全协议。云端使用 HTTPS，本地 Ollama 可填
        http://127.0.0.1:11434/v1。更换地址需重新填写密钥。
      </p>
      <div className="grid">
        <Field
          label="选择服务"
          v={p.name}
          options={unique([...vendors, ...a.map((x) => x.name), p.name])}
          set={provider}
        />
        {Object.keys(blank).map((k, i) => (
          <Field
            key={k}
            label={
              [
                "配置名",
                "API Base URL（含版本路径）",
                "Model Name",
                "API Key（留空保留原值）",
                "Temperature",
                "Max Tokens",
                "超时秒数",
              ][i]
            }
            type={i === 3 ? "password" : i > 3 ? "number" : "text"}
            step="any"
            v={p[k]}
            set={(v) => edit({ ...p, [k]: v })}
          />
        ))}
        <Field
          label="管理员令牌（远程管理）"
          type="password"
          v={token}
          set={auth}
        />
      </div>
      <footer>
        <button className="primary" onClick={() => save(false)}>
          保存并设为默认
        </button>
        <button onClick={() => save(true)}>保存并测试连接</button>
      </footer>
      <p>{msg}</p>
    </article>
  );
}
export function AI({ initial, words, change, summary, current }) {
  let { a, msg, say } = useProviders();
  const [task, t] = useState(initial.task || tasks[0]),
    [input, write] = useState(
      initial.text ??
        current
          .slice(0, 4)
          .map((w) => w.word)
          .join(", "),
    ),
    [theme, set] = useState("校园生活"),
    [level, l] = useState("高一"),
    [type, y] = useState("应用文"),
    [provider, p] = useState(localStorage.provider || ""),
    [out, result] = useState({}),
    [busy, wait] = useState(false),
    [id, select] = useState(current[0]?.id || words[0]?.id);
  const name = a.some((x) => x.name === provider) ? provider : a[0]?.name;
  async function run() {
    if (!input.trim()) return say("请填写学习内容");
    if (!name) return say("请先在设置中配置 AI 模型");
    try {
      wait(true);
      result({});
      say("正在生成…");
      let r = await api("generate", {
        task,
        provider: name,
        input: JSON.stringify({
          内容: input,
          主题: theme,
          年级: level,
          文体: task === "AI作文" ? type : undefined,
          学习摘要: task === tasks[8] ? summary : undefined,
        }),
      });
      result(r);
      say("AI 生成内容，请核验后使用");
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  let terms = input.match(/[a-zA-Z]+/g) || [];
  function mark(s) {
    return terms.length && terms.length < 100
      ? s
          .split(new RegExp("\\b(" + terms.join("|") + ")\\b", "gi"))
          .map((x, i) => (i % 2 ? <mark key={i}>{x}</mark> : x))
      : s;
  }
  return (
    <>
      <h1>AI 学习</h1>
      <article>
        <p>
          生成时将输入发送至所选服务。在线模型需要联网，本地模型需要本机服务运行。
        </p>
        <fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}
          onChange={() => { result({}); say(""); }}>
        <div className="grid">
          <Field
            label="学习任务"
            options={tasks}
            v={task}
            set={(v) => {
              t(v);
              result({});
            }}
          />
          <Field
            label="模型配置"
            options={a.map((x) => x.name)}
            v={name || ""}
            set={(v) => {
              p(v);
              localStorage.provider = v;
            }}
          />
          <Field
            label="难度"
            options={["高一", "高二", "高三"]}
            v={level}
            set={l}
          />
          {task === "AI作文" && (
            <Field
              label="文体"
              v={type}
              set={y}
              options={["应用文", "读后续写", "议论文", "说明文", "记叙文"]}
            />
          )}
          <Field label="主题" v={theme} set={set} />
        </div>
        <textarea
          rows={4}
          placeholder="目标单词、完整句子或学习要求"
          value={input}
          onChange={(e) => write(e.target.value)}
        />
        </fieldset>
        <footer>
          <button
            disabled={busy || !current.length}
            onClick={() => { result({}); say(""); write(current.map((w) => w.word).join(", ")); }}
          >
            使用当前早读词汇
          </button>
          <button disabled={busy} className="primary" onClick={run}>
            生成{task}
          </button>
          {msg}
        </footer>
      </article>
      {Object.keys(out).length > 0 && (
        <article>
          <div className={task === "句子分析" ? "grid" : ""}>
            {Object.entries(out).map(([k, v]) => (
              <article key={k}>
                <h2>
                  <em>{k}</em>
                </h2>
                <pre>{mark(v)}</pre>
              </article>
            ))}
          </div>
          <footer>
            <select
              style={{ width: 220 }}
              value={id}
              onChange={(e) => select(e.target.value)}
            >
              {words.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.word} · {x.unit}
                </option>
              ))}
            </select>
            <button
              disabled={!id}
              onClick={() => {
                change(
                  words.map((w) =>
                    w.id === id
                      ? {
                          ...w,
                          notes:
                            (w.notes || "") +
                            "\nAI · " +
                            task +
                            "\n" +
                            Object.entries(out)
                              .map((x) => x.join(" · "))
                              .join("\n"),
                        }
                      : w,
                  ),
                );
                say("已存入词条笔记");
              }}
            >
              保存至词库笔记
            </button>
          </footer>
        </article>
      )}
    </>
  );
}
