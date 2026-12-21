import { useState } from "react";
import { Field } from "./ui";
const lessons =
  `名词和代词|one 代替同类单数事物，it 指原物|one / it|I lost my pen and bought a new ___.|我丢了笔，又买了一支。|one|指代对象是否相同
冠词|首次提到单数可数名词时，元音音素前用 an|an + 名词|It took me ___ hour.|我花了一小时。|an|hour 的 h 不发音
形容词和副词|修饰动作通常用副词|动词 + 副词|She spoke ___ (clear).|她说得很清楚。|clearly|不能用形容词直接修饰 spoke
介词和介词短语|介词后接动词时常用动名词|look forward to doing|I look forward to ___ (meet) you.|我期待见到你。|meeting|此处 to 是介词
动词时态|过去开始并持续至今的状态用现在完成时|have/has + 过去分词|I ___ (know) her since 2020.|我从2020年起就认识她。|have known|since 提示持续至今
被动语态|主语承受动作时使用被动|be + 过去分词|The bridge ___ (build) last year.|这座桥去年建成。|was built|不要漏掉 be
非谓语动词|表示目的常用不定式|to + 动词原形|He got up early ___ (catch) the bus.|他早起赶公交车。|to catch|目的与结果的辨别
定语从句|先行词指人，非限制性从句中作主语用 who|名词, who + 谓语|Tom, ___ lives nearby, walks to school.|汤姆住得近，走路上学。|who|逗号后不能用 that 引导此从句
名词性从句|从句缺少事物宾语时可用 what|what + 主语 + 谓语|I know ___ you mean.|我知道你的意思。|what|that 不充当宾语
状语从句|时间状语从句表示将来时常用一般现在时|when + 一般现在时|I will call when he ___ (arrive).|他到了我就打电话。|arrives|主将从现
虚拟语气|与过去事实相反时条件句用过去完成时|If + had done, would have done|If I ___ (leave) earlier, I would have caught it.|要是早点出发，我就赶上了。|had left|分清虚拟的时间
倒装句|否定副词置于句首常用部分倒装|Never + 助动词 + 主语|Never ___ (have) I seen such a view.|我从未见过这样的景色。|have|助动词提前
强调句|突出时间或地点等成分|It is/was ... that ...|It was yesterday ___ we met.|我们正是昨天见面的。|that|去掉框架后句子仍完整
主谓一致|主语中心词决定谓语单复数|A with B + 谓语|Tom with his friends ___ (be) here now.|汤姆和朋友们现在在这里。|is|with 后的复数不决定谓语
特殊句式|祈使句以动词原形开头，可与 and 连用表示条件|祈使句 + and + 陈述句|___ (work) hard and you will improve.|努力就会进步。|Work|不要把开头改成分词`
    .split("\n")
    .map((x) => x.split("|"));
export function Grammar({ ai }) {
  let [i, set] = useState(7),
    [answer, type] = useState(""),
    [checked, check] = useState(false),
    [text, write] = useState("The boy who won the race is my friend.");
  let [name, rule, structure, ex, cn, key, focus] = lessons[i];
  return (
    <>
      <h1>语法课堂</h1>
      <article>
        <Field
          label="知识点"
          options={lessons.map((x) => x[0])}
          v={name}
          set={(n) => {
            set(lessons.findIndex((x) => x[0] === n));
            check(false);
            type("");
          }}
        />
        <p>{rule}</p>
        <h2>
          <em>{structure}</em>
        </h2>
        <p>考点与易错提示 · {focus}</p>
        <h3>{ex}</h3>
        <p>{cn}</p>
        <input
          aria-label="语法答案"
          value={answer}
          onKeyDown={(e) => {
            if (e.key === "Enter" && answer.trim()) check(true);
          }}
          onChange={(e) => {
            check(false);
            type(e.target.value);
          }}
        />
        <footer>
          <button
            disabled={!answer.trim()}
            className="primary"
            onClick={() => check(true)}
          >
            检查答案
          </button>
          <button
            onClick={() => {
              set((i + 1) % lessons.length);
              type("");
              check(false);
            }}
          >
            下一知识点
          </button>
          <button onClick={() => ai("语法讲解", name + " " + structure)}>
            AI 拓展讲解
          </button>
        </footer>
        {checked && (
          <p>
            {key.toLowerCase() === answer.trim().toLowerCase()
              ? "正确"
              : "参考答案 · " + key}
            　{ex.replace("___", key).replace(/ \(\w+\)/, "")}
          </p>
        )}
      </article>
      <article>
        <h2>句子结构分析</h2>
        <p>通过模型分析主干、修饰语、从句与非谓语结构。</p>
        <input value={text} onChange={(e) => write(e.target.value)} />
        <footer>
          <button className="active" onClick={() => ai("句子分析", text)}>
            进入 AI 分析
          </button>
        </footer>
      </article>
    </>
  );
}
