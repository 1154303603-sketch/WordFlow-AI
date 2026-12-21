import { get, put, sql, seal, open } from "./db.js";
export async function providers(config) {
  if (config) {
    let { name, url, model, key, temp, max, timeout } = config;
    let u = new URL(url);
    if (
      !name ||
      !model ||
      u.username ||
      u.password ||
      u.search ||
      u.hash ||
      !(
        u.protocol === "https:" ||
        (u.protocol === "http:" &&
          ["localhost", "127.0.0.1", "host.docker.internal"].includes(
            u.hostname,
          ))
      ) ||
      ![temp, max, timeout].every(Number.isFinite) ||
      temp < 0 ||
      temp > 2 ||
      max < 1 ||
      max > 64000 ||
      timeout < 1 ||
      timeout > 300
    )
      throw Error();
    let prev = await get("providers", name);
    await put("providers", name, {
      name,
      url,
      model,
      temp,
      max,
      timeout,
      secret: key ? seal(key) : prev?.url === url ? prev.secret : "",
    });
  }
  return (await sql("SELECT data FROM providers")).map((r) => {
    let { secret, ...cfg } = JSON.parse(r.data);
    return { ...cfg, hasKey: !!secret };
  });
}
export const fields = [
  "正文",
  "中文翻译",
  "语法分析",
  "句型",
  "素材",
  "待核验",
];
export const parts = [
  "主语",
  "谓语",
  "宾语",
  "定语",
  "状语",
  "补语",
  "从句",
  "非谓语",
];
export class LearningError extends Error {}

function readable(value) {
  if (Array.isArray(value)) return value.map(readable).filter(Boolean).join("\n");
  if (value && typeof value === "object")
    return Object.entries(value).map(([k,v]) => k + "：" + readable(v)).join("\n");
  return String(value ?? "").trim();
}

export async function generate({ provider, task, input }) {
  let p = await get("providers", provider);
  if (!p) throw new LearningError("请在设置中重新选择并保存模型");
  if (typeof input !== "string" || !input.trim()) throw new LearningError("请填写学习内容");
  if (input.length > 16000) throw new LearningError("内容和选项合计超过 16000 字符，请分段生成");
  let keys =
    task === "句子分析"
      ? parts
      : task === "单词辨析"
        ? [
            "中文含义",
            "词性区别",
            "使用场景",
            "固定搭配",
            "例句",
            "易错点",
            "考查方式",
            "待核验",
          ]
        : fields;
  let r = await fetch(p.url.replace(/\/$/, "") + "/chat/completions", {
    method: "POST",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      ...(p.secret ? { Authorization: "Bearer " + open(p.secret) } : {}),
    },
    body: JSON.stringify({
      model: p.model,
      temperature: p.temp,
      max_tokens: p.max,
      messages: [
        {
          role: "system",
          content:
            "面向中国大陆高中英语课堂，参考高中课标，英语自然简明，中文解释语法，区分英美用法。优先校园、社会、科技、环保、文化和高考题型。不得编造词义、用法或考频，不确定则注明需核验。作文自然使用目标词，不堆砌。句子分析逐项引用原句片段。只返回 JSON 对象，严格使用以下全部键，每项纯字符串，无内容填无：" +
            keys.join("、"),
        },
        { role: "user", content: task + "\n" + input },
      ],
    }),
    signal: AbortSignal.timeout(p.timeout * 1000),
  });
  if (!r.ok) throw new LearningError(
    [401,403].includes(r.status) ? "模型授权失败，请检查密钥和访问权限" :
    r.status === 429 ? "请求过于频繁或额度不足，请检查额度后重试" :
    "模型服务请求失败（HTTP " + r.status + "），请检查模型名称和参数");
  const choice = (await r.json()).choices?.[0];
  if (choice?.finish_reason === "length")
    throw new LearningError("回答被截断，请缩短输入或在设置中调高 Max Tokens");
  const raw = choice?.message?.content;
  if (typeof raw !== "string" || !raw.trim()) throw new LearningError("模型未返回文字，请调整内容或更换模型");
  const text = raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi, "").trim();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    if (text && !/^[\[{]/.test(text)) return { 学习结果: text };
    throw new LearningError("模型返回的格式不完整，请重新生成");
  }
  const output = Object.fromEntries(keys.map(k => [k, readable(data?.[k])]).filter(([,v]) => v));
  if (Object.keys(output).length) return output;
  const answer = readable(data);
  if (answer) return { 学习结果: answer };
  throw new LearningError("模型返回了空结果，请重新生成");
}
