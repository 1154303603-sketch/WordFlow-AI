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
export async function generate({ provider, task, input }) {
  let p = await get("providers", provider);
  if (!p || typeof input !== "string" || input.length > 16000) throw Error();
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
  if (!r.ok) throw Error();
  let data = JSON.parse(
    (await r.json()).choices[0].message.content.replace(
      /^```(?:json)?|```\s*$/g,
      "",
    ),
  );
  if (keys.some((k) => typeof data[k] !== "string" || !data[k].trim()))
    throw Error();
  return Object.fromEntries(keys.map((k) => [k, data[k]]));
}
