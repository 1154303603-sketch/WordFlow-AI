import { useEffect, useState } from "react";
import { Field, Modal, drills } from "./ui";
import { ipa } from "./catalog";
import { shuffle } from "./model";
import { speak, stop } from "./audio";
import { save } from "./io";
import { Recorder } from "./recorder";
const types = ["看中文说英文", "看英文说中文", "听音拼写", "首字母提示"],
  masks = ["隐藏英文", "隐藏中文", "隐藏音标", "例句填空"],
  links = ["首字母", "词义", "词性", "同义词", "词根词缀"];
function related(a, b, k) {
  return [
    a.word.at(-1).toLowerCase() === b.word[0].toLowerCase(),
    a.cn.split(/[；，、]/).some((x) => b.cn.includes(x)) ||
      a.synonym === b.word,
    a.pos && a.pos === b.pos,
    a.synonym === b.word || b.synonym === a.word,
    (a.roots && a.roots === b.roots) || a.derived === b.word,
  ][k];
}
export function Quiz({ kind: k, words: source, plan, close, log }) {
  const [words] = useState(source);
  const opts = [
    types,
    masks,
    ["听音拼写"],
    ["单词", "例句"],
    links,
    types,
    ["本地对照"],
  ][k];
  const [mode, set] = useState(opts[0]),
    [n, count] = useState(Math.min(10, words.length)),
    [r, repeat] = useState(plan.repeat),
    [list, start] = useState<any[]>(null),
    [results, record] = useState([]),
    [input, write] = useState(""),
    [open, flip] = useState(false),
    [wait, next] = useState<any>(false),
    [warn, message] = useState(""),
    [pair, choose] = useState(
      words.find((w) => w.similar)?.word || words[0]?.word,
    );
  const i = results.length,
    w = list?.[i],
    audio = mode === "听音拼写",
    j = opts.indexOf(mode);
  useEffect(() => {
    if (!w || !audio || wait) return;
    let live = true;
    (async () => {
      for (let m = 0; m < r && live; m++) await speak(w, plan, "英文", message);
    })();
    return () => {
      live = false;
      stop();
    };
  }, [i, list, wait, audio]);
  useEffect(() => {
    if (wait) {
      let t = setTimeout(() => {
        next(false);
        flip(false);
        write("");
        record((x) => x.concat(wait as any));
      }, 1600);
      return () => clearTimeout(t);
    }
  }, [wait]);
  function score(ok) {
    if (wait) return;
    stop();
    log(w, drills[k], ok);
    flip(true);
    next({ 单词: w.word, 答案: input, 正确: ok ? "是" : "否" } as any);
  }
  const partner = words.find((x) => x.word === pair)?.similar;
  const choices =
    w && k === 4
      ? words.filter((b) => !list.includes(b) && related(w, b, j))
      : [];
  return (
    <Modal title={drills[k]} close={close}>
      {!words.length ? (
        <p>当前没有符合条件的词汇。</p>
      ) : k === 6 ? (
        <>
          <Field
            label="选择易混词"
            options={Array.from(new Set(words.map((w) => w.word)))}
            v={pair}
            set={choose}
          />
          <div className="grid">
            {words
              .filter((x) => x.word === pair || x.word === partner)
              .filter((x, i, a) => i === a.findIndex((y) => y.word === x.word))
              .map((x) => (
                <article key={x.id}>
                  <h2>{x.word}</h2>
                  {x.pos} {x.cn}
                  <p>{x.en}</p>
                  {x.phrase}
                  <p>{x.example}</p>考点 · {x.focus}
                  <p>易错 · {x.error}</p>
                </article>
              ))}
          </div>
          通过「形近词」字段配对
        </>
      ) : !list ? (
        <>
          <div className="grid">
            <Field label="题型" v={mode} options={opts} set={set} />
            <Field label="抽取数量" type="number" v={n} set={count} />
            {audio && (
              <Field label="播放次数" type="number" v={r} set={repeat} />
            )}
          </div>
          <button
            className="primary"
            onClick={() => {
              if (
                !Number.isInteger(n) ||
                n < 1 ||
                !Number.isInteger(r) ||
                r < 1 ||
                r > 20
              )
                return alert("检查数量和次数（1–20）");
              let eligible = words.filter((w) =>
                mode === "例句填空"
                  ? w.example?.toLowerCase().includes(w.word.toLowerCase())
                  : mode === "例句"
                    ? !!w.example
                    : mode === "隐藏音标"
                      ? !!ipa(w, plan.accent)
                      : true,
              );
              if (!eligible.length)
                return message(
                  "当前范围缺少该题型所需的音标或例句，请切换题型或单元",
                );
              message("");
              let pool = shuffle(eligible).filter(
                (a) =>
                  k !== 4 || words.some((b) => a !== b && related(a, b, j)),
              );
              if (!pool.length)
                return message("当前词库没有该关联，请补充词条或换一种规则");
              count(Math.min(n, k === 4 ? words.length : pool.length));
              start(pool.slice(0, k === 4 ? 1 : n));
            }}
          >
            开始练习
          </button>
        </>
      ) : !w ? (
        <>
          <h2>
            完成 {i} 题{" "}
            {k !== 3 &&
              " · 正确率 " +
                Math.round(
                  (results.filter((x) => x.正确 === "是").length / i) * 100,
                ) +
                "%"}
          </h2>
          {results.map((x) => (
            <p key={results.indexOf(x)}>
              {x.单词}　{x.答案}　{x.正确}
            </p>
          ))}
          <button
            className="wide"
            onClick={() => save(results, drills[k], "csv")}
          >
            导出报告
          </button>
        </>
      ) : (
        <>
          <p>
            {i + 1} / {k === 4 ? n : list.length} · {mode}
          </p>
          <h1>
            {audio
              ? "听音写词"
              : k === 1
                ? [
                    w.cn,
                    w.word,
                    w.word + " · " + w.cn,
                    w.example?.replace(
                      new RegExp(
                        "\\b" +
                          w.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
                          "\\b",
                        "gi",
                      ),
                      "_____",
                    ) || w.cn,
                  ][j]
                : k === 3 && j
                  ? w.example
                  : k === 4
                    ? w.word + " · " + w.cn
                    : j === 1
                      ? w.word
                      : w.cn + (j === 3 ? " · " + w.word[0] + "…" : "")}
          </h1>
          {(audio || k === 3) && (
            <button
              onClick={() =>
                speak(w, plan, k === 3 && j ? "例句" : "英文", message)
              }
            >
              播放发音
            </button>
          )}
          {k === 3 ? (
            <Recorder
              key={w.id}
              text={j ? w.example : w.word}
              advance={() => record(results.concat({ 单词: w.word }))}
            />
          ) : k === 4 ? (
            <>
              <p>
                根据{mode}接龙 {j === 0 && " · 上词尾字母为下词首字母"}
              </p>
              <footer>
                {shuffle([
                  ...choices.slice(0, 1),
                  ...words
                    .filter((b) => !choices.includes(b) && b !== w)
                    .slice(0, 3),
                ]).map((b) => (
                  <button
                    key={b.id}
                    onClick={() => {
                      if (wait) return;
                      if (!choices.includes(b)) {
                        log(w, drills[k], false);
                        return message("再试一次");
                      }
                      message("");
                      if (i + 1 < n) start([...list, b]);
                      score(true);
                    }}
                  >
                    {b.word}
                  </button>
                ))}
              </footer>
              {!choices.length && (
                <button onClick={close}>已无关联词，结束</button>
              )}
            </>
          ) : (
            <>
              {audio && !open ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    score(input.trim().toLowerCase() === w.word.toLowerCase());
                  }}
                >
                  <input
                    autoFocus
                    value={input}
                    onChange={(e) => write(e.target.value)}
                  />
                  <button className="primary">检查拼写</button>
                </form>
              ) : open ? (
                <>
                  <p>
                    {wait
                      ? "结果 · " +
                        ((wait as any).正确 === "是" ? "正确" : "需复习")
                      : ""}
                  </p>
                  <h2>
                    {w.word} {ipa(w, plan.accent)} {w.cn}
                  </h2>
                  {w.example}
                  {!wait && (
                    <footer>
                      <button onClick={() => score(false)}>需复习</button>
                      <button className="primary" onClick={() => score(true)}>
                        已掌握
                      </button>
                    </footer>
                  )}
                </>
              ) : (
                <button className="wide" onClick={() => flip(true)}>
                  揭示答案并自评
                </button>
              )}
            </>
          )}
        </>
      )}
      <p>{warn}</p>
    </Modal>
  );
}
