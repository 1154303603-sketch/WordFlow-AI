export const columns =
  "word cn pos uk us en example phrase syllables stress roots synonym antonym derived similar focus extra error category source scope audioUK audioUS book grade volume unit theme notes phonetic headword credit".split(
    " ",
  );
export const titles =
  "英文 中文 词性 英式音标 美式音标 英文释义 例句 固定搭配 音节 重音 词根词缀 同义词 反义词 派生词 形近词 考点 熟词生义 易错点 分类 数据来源 统计口径 英音路径 美音路径 教材 年级 册别 单元 主题 笔记 通用音标 课标词头 例句来源".split(
    " ",
  );
export const groups = ["book", "grade", "volume", "unit"];
export const categories =
  "课标词汇 高中词汇 高考高频词 阅读理解高频词 完形填空高频词 语法填空高频词 应用文写作 读后续写 熟词生义 高频短语 重点动词 重点形容词 重点副词 易混淆词".split(
    " ",
  );
export const base = {
  book: "原创示例",
  grade: "高一",
  volume: "必修一",
  unit: "Unit 1",
  theme: "Teenage Life",
};
export const seed =
  `challenge|挑战|n./v.|ˈtʃælɪndʒ|a difficult task|Starting a new school is a real challenge.|face a challenge|chal·lenge|challenging|test|重点动词|challenge sb to do|迎接挑战常用 meet a challenge
volunteer|志愿者；自愿做|n./v.|ˌvɒlənˈtɪə/ˌvɑːlənˈtɪr|offer to help freely|I volunteer at our school library.|volunteer to help|vol·un·teer|voluntary|offer|应用文写作|不定式|volunteer to do
prefer|更喜欢|v.|prɪˈfɜː/prɪˈfɝː|like one thing more|I prefer reading to watching TV.|prefer A to B|pre·fer|preference|favor|重点动词|平行结构|to 后接名词或动名词
responsible|负责的|adj.|rɪˈspɒnsəbl/rɪˈspɑːnsəbl|having a duty|I am responsible for our class blog.|be responsible for|re·spon·si·ble|responsibility|accountable|重点形容词|介词搭配|对某事负责用 for
adapt|适应；改编|v.|əˈdæpt|change to fit|It takes time to adapt to a new class.|adapt to change|a·dapt|adaptation|adjust|易混淆词|适应环境|adapt to doing
adopt|采纳；收养|v.|əˈdɒpt/əˈdɑːpt|take up or accept|We adopt a new way of learning.|adopt a plan|a·dopt|adoption|accept|易混淆词|采纳方案|直接接宾语
affect|影响|v.|əˈfekt|influence|Sleep can affect your memory.|affect health|af·fect|affection|influence|易混淆词|动词作谓语|直接接宾语
effect|效果；影响|n.|ɪˈfekt|a result|Exercise has a positive effect on sleep.|have an effect on|ef·fect|effective|result|易混淆词|名词作宾语|影响对象前用 on
economic|经济的|adj.|ˌiːkəˈnɒmɪk/ˌiːkəˈnɑːmɪk|related to the economy|We discussed economic growth in class.|economic growth|ec·o·nom·ic|economy|financial|易混淆词|经济话题|不表示节俭
economical|节约的|adj.|ˌiːkəˈnɒmɪkl/ˌiːkəˈnɑːmɪkl|using little money or fuel|Cycling is an economical way to travel.|an economical car|ec·o·nom·i·cal|economy|thrifty|易混淆词|节省资源|经济政策用 economic
adjust|调整；适应|v.|əˈdʒʌst|change slightly|We adjust our plans every week.|adjust to school life|ad·just|adjustment|adapt|重点动词|适应变化|adjust to doing
test|测试；考验|n./v.|test|an examination|We have a spelling test today.|take a test|test|testing|challenge|重点动词|动名同形|参加考试用 take`
    .split("\n")
    .map((line, i) => {
      const [
          word,
          cn,
          pos,
          ipa,
          en,
          example,
          phrase,
          syllables,
          derived,
          synonym,
          category,
          focus,
          error,
        ] = line.split("|"),
        [uk, us = uk] = ipa.split("/");
      return {
        ...base,
        id: "sample-" + i,
        word,
        cn,
        pos,
        uk: "/" + uk + "/",
        us: "/" + us + "/",
        en,
        example,
        phrase,
        syllables,
        derived,
        synonym,
        category,
        focus,
        error,
        source: "原创教学示例",
        roots:
          i === 8 || i === 9 ? "econom-" : i === 4 || i === 10 ? "ad-" : word,
        similar:
          i >= 4 && i < 10
            ? ["adopt", "adapt", "effect", "affect", "economical", "economic"][
                i - 4
              ]
            : "",
        stress: "见音标 ˈ 或单音节",
        antonym:
          {
            responsible: "irresponsible",
            economic: "uneconomic",
            economical: "wasteful",
            adopt: "reject",
          }[word] || "",
        extra: i === 7 ? "v. 实现，促成" : "",
      };
    });
export type Word = Record<string, string>;
export const modes = [
  "单词循环",
  "英汉交替",
  "纯英语",
  "听力模式",
  "随机抽查",
  "自定义",
];
export const defaults = {
  ...base,
  mode: modes[0],
  start: 1,
  count: 30,
  order: "正序",
  repeat: 1,
  gap: 2,
  accent: "美式",
  speed: 1,
  zh: true,
  ex: true,
  ph: false,
  steps: "英文 中文 搭配 例句",
};
export function sequence(p) {
  const steps = [
    ["英文", p.zh && "中文", p.ph && "搭配", p.ex && "例句"],
    ["英文", "中文", "英文", "中文"],
    ["英文", "例句"],
    ["英文"],
    ["中文"],
    p.steps.trim().split(/[,，\s]+/),
  ][modes.indexOf(p.mode)].filter(Boolean);
  if (
    !steps.length ||
    steps.some((s) => !["英文", "中文", "搭配", "例句"].includes(s))
  )
    throw Error("自定义流程请用空格分隔英文 中文 搭配 例句");
  return Array.from({ length: p.repeat }, () => steps).flat();
}
export function shuffle(a) {
  let b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
export function selectWords(words, p) {
  let a = words
    .filter((w) => groups.every((k) => w[k] === p[k]))
    .slice(p.start - 1);
  return (
    p.order === "随机" || p.mode === modes[4]
      ? shuffle(a)
      : p.order === "倒序"
        ? a.reverse()
        : a
  ).slice(0, p.count);
}
export const key = (w) =>
  [...groups, "word"].map((k) => w[k].trim().toLowerCase()).join("|");
export function validate(rows: Word[], existing: Word[]) {
  let seen = new Set(existing.map(key));
  if (!rows.length) throw Error("没有词条");
  return rows.map((row, i) => {
    const w: Word = Object.fromEntries(
      columns.map((k) => [k, String(row[k] ?? "").trim()]),
    );
    if (![...groups, "word", "cn"].every((k) => w[k]) || !/[a-z]/i.test(w.word))
      throw Error("第 " + (i + 1) + " 条缺少英文、中文或教材信息");
    if (seen.has(key(w))) throw Error("同单元重复词条 " + w.word);
    if (w.category.includes("高频") && (!w.source || !w.scope))
      throw Error("高频分类需要数据来源与统计口径");
    if ([w.audioUK, w.audioUS].some((a) => a && !/^\/audio\/[\w.-]+$/.test(a)))
      throw Error("音频路径格式 /audio/文件名.mp3");
    seen.add(key(w));
    return { ...w, id: uid() };
  });
}
export function uid() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}
export const unique = (a) => Array.from(new Set(a));
export function valid(p) {
  for (let k of ["start", "count", "repeat", "gap", "speed"])
    if (
      !Number.isFinite(+p[k]) ||
      +p[k] < (k === "gap" ? 0 : k === "speed" ? 0.5 : 1) ||
      +p[k] > ({ repeat: 20, gap: 120, speed: 2 }[k] || 100000) ||
      (k !== "speed" && !Number.isInteger(+p[k]))
    )
      throw Error("检查范围、次数 (1–20)、停顿 (0–120) 和语速 (0.5–2)");
  sequence(p);
}
