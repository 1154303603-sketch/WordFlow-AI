import { useEffect, useState } from "react";
import { groups, modes, selectWords, sequence, unique, valid } from "./model";
import { Field, Modal, drills, BankSwitch } from "./ui";
import { ipa, book, standardBook, migratePlan, textbook } from "./catalog";
import { speak, stop } from "./audio";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Maximize,
  List,
  X,
} from "lucide-react";
export function Plan({ pickBank, plan, change, words, start, practice }) {
  const [saved, set] = useState(JSON.parse(localStorage.plans || "{}"));
  function edit(k, v) {
    let next = { ...plan, [k]: v };
    if (groups.includes(k)) {
      let w = words.find((w) =>
        groups.slice(0, groups.indexOf(k) + 1).every((g) => w[g] === next[g]),
      );
      if (w) {
        for (let g of [...groups, "theme"]) next[g] = w[g];
        next.start = 1;
      }
    }
    change(next);
  }
  let f = (k, label, options?, type = "number") => (
    <Field
      key={k}
      label={label}
      v={plan[k]}
      set={(v) => edit(k, v)}
      options={options}
      type={type}
    />
  );
  function persist(next) {
    localStorage.plans = JSON.stringify(next);
    set(next);
  }
  return (
    <>
      <div className="row">
        <h1>早读计划</h1>
        <button className="primary" onClick={start}>
          <Play />
          开始早读 · {selectWords(words, plan).length} 词
        </button>
      </div>
      <article>
        <div className="row">
          <h2>选择范围</h2>
          <BankSwitch active={plan.book} pick={pickBank} />
        </div>
        {plan.book === textbook && (
          <p>
            人教版 2019 ·
            依据单元主题选编，非教材原词表。下方选择册别和单元，或切换至自行导入的教材。
          </p>
        )}
        {plan.book === standardBook && (
          <p>
            2025 修订课标附录 2 ·
            选择必修、选择性必修或义务教育衔接。词条跨字母混排，每组最多 30 词。
          </p>
        )}
        {plan.book === book && (
          <p>
            ECDICT ·
            跨字母混排。基础册为同时标记中考和高考的词，进阶册为其余高考标签词。没有搭配或例句时自动跳过。
          </p>
        )}
        <div className="grid">
          {groups.map((k, i) =>
            f(
              k,
              ["词库 / 教材", "年级 / 版本", "册别", "单元"][i],
              unique(
                words
                  .filter((w) =>
                    groups.slice(0, i).every((g) => w[g] === plan[g]),
                  )
                  .map((w) => w[k]),
              ),
            ),
          )}
        </div>
        <div className="grid">
          {f("start", "起始序号")}
          {f("count", "最多词数")}
          {f("order", "朗读顺序", ["正序", "倒序", "随机"])}
          {f("mode", "早读模式", modes)}
        </div>
        <h2>播放设置</h2>
        <div className="grid">
          {f("accent", "口音", ["美式", "英式"])}
          {f("speed", "语速", [0.5, 0.75, 1, 1.25, 1.5, 2])}
          {f("repeat", "每词播放轮数")}
          {f("gap", "停顿（秒）")}
        </div>
        {plan.mode === modes[0] && (
          <footer>
            {["zh", "ex", "ph"].map((k, i) => (
              <span key={k}>
                <input
                  type="checkbox"
                  checked={plan[k]}
                  onChange={() => edit(k, !plan[k])}
                />
                {["中文", "例句", "固定搭配"][i]}
              </span>
            ))}
          </footer>
        )}
        {plan.mode === modes[5] &&
          f("steps", "流程（用空格排列 英文 中文 搭配 例句）", null, "text")}
        <footer>
          <button
            className="wide"
            onClick={() => {
              try {
                valid(plan);
                let n = prompt("计划名称");
                if (n) persist({ ...saved, [n]: plan });
              } catch (e) {
                alert(e);
              }
            }}
          >
            保存为新计划
          </button>
          {Object.keys(saved).map((n) => (
            <span key={n}>
              <button onClick={() => change(migratePlan(saved[n]))}>{n}</button>
              <button
                aria-label="移除计划"
                onClick={() => {
                  let s = { ...saved };
                  delete s[n];
                  persist(s);
                }}
              >
                <X />
              </button>
            </span>
          ))}
        </footer>
      </article>
      <article>
        <h2>专项练习</h2>
        <footer>
          {drills.map((n, i) => (
            <button className="active" key={n} onClick={() => practice(i)}>
              {n}
            </button>
          ))}
        </footer>
      </article>
    </>
  );
}
export const full = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.().catch(() => {});
export function Stage({ list, plan, exit, log }) {
  const [idx, jump] = useState(0),
    [playing, play] = useState(true),
    [token, restart] = useState(0),
    [drawer, show] = useState(false),
    [p, set] = useState(plan),
    [time, tick] = useState(new Date()),
    [warning, warn] = useState(""),
    [reveal, flip] = useState(false);
  let w = list[idx],
    hidden = !reveal && [modes[3], modes[4]].includes(p.mode);
  const move = (i) => {
    jump(Math.max(0, i));
    restart((t) => t + 1);
    flip(false);
  };
  const replay = () => {
    move(w ? idx : 0);
    play(true);
  };
  useEffect(() => {
    let id = setInterval(() => tick(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!playing || !w) return;
    let alive = true,
      t,
      begin = Date.now(),
      completed = false;
    (async () => {
      for (let step of sequence(p)) {
        await speak(w, p, step, warn);
        if (!alive) return;
      }
      t = setTimeout(() => {
        completed = true;
        move(idx + 1);
      }, p.gap * 1000);
    })();
    return () => {
      alive = false;
      clearTimeout(t);
      stop();
      log(w, "早读", undefined, Date.now() - begin, completed);
    };
  }, [idx, playing, p, token]);
  useEffect(() => {
    const key = (e) => {
      if (
        drawer ||
        (e.repeat && e.code === "Space") ||
        (e.target.tagName === "SELECT" && e.code !== "Space")
      )
        return;
      const fn = {
        Space: () => play(!playing),
        ArrowLeft: () => move(idx - 1),
        ArrowRight: () => move(idx + 1),
        KeyR: replay,
        KeyF: full,
      }[e.code];
      if (fn) {
        e.preventDefault();
        fn();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <div className="stage">
      <div>
        <div className="row">
          <button
            onClick={() => {
              play(false);
              show(true);
            }}
          >
            <List />
            {p.book} · {p.volume} · {p.unit}
          </button>
          {Math.min(idx + 1, list.length)} / {list.length}
          <span>
            {time.toLocaleTimeString()}
            <button onClick={full} aria-label="全屏">
              <Maximize />
            </button>
            <button onClick={exit}>退出</button>
          </span>
        </div>
        <progress max={list.length} value={w ? idx + 1 : list.length} />
      </div>
      {w ? (
        <div>
          {hidden ? (
            <>
              <h1>{p.mode === modes[3] ? "听音辨词" : w.cn}</h1>
              <footer>
                <button onClick={() => flip(true)}>揭示答案</button>
              </footer>
            </>
          ) : (
            <>
              <h1>{w.word}</h1>
              <p className="ipa">
                {ipa(w, p.accent)
                  ? (w.phonetic ? "通用音标" : p.accent) +
                    " " +
                    ipa(w, p.accent)
                  : "暂无音标"}
              </p>
              {p.mode !== modes[2] && (
                <h2>
                  {w.pos} {w.cn}
                </h2>
              )}
              <div className="context">
                {w.phrase && (
                  <div className="phrase">
                    <em>{w.phrase}</em>
                  </div>
                )}
                {w.example && <div className="example">{w.example}</div>}
              </div>
            </>
          )}
          <p>{warning}</p>
        </div>
      ) : (
        <h1>早读完成</h1>
      )}
      <footer>
        {w && (
          <>
            <button onClick={() => move(idx - 1)}>
              <SkipBack />
              上一个
            </button>
            <button className="primary" onClick={() => play(!playing)}>
              {playing ? <Pause /> : <Play />}
              {playing ? "暂停" : "继续"}
            </button>
            <button onClick={() => move(idx + 1)}>
              下一个
              <SkipForward />
            </button>
          </>
        )}
        <button onClick={replay}>
          <RotateCcw />
          重播
        </button>
        <select
          aria-label="语速"
          value={p.speed}
          onChange={(e) => set({ ...p, speed: +e.target.value })}
        >
          {[0.5, 0.75, 1, 1.25, 1.5, 2].map((x) => (
            <option value={x} key={x}>
              {x}×
            </option>
          ))}
        </select>
      </footer>
      {drawer && (
        <Modal title="课堂设置" close={() => show(false)}>
          <div className="grid">
            <Field
              label="模式"
              options={modes}
              v={p.mode}
              set={(mode) => set({ ...p, mode })}
            />
            <Field
              label="口音"
              options={["美式", "英式"]}
              v={p.accent}
              set={(accent) => set({ ...p, accent })}
            />
          </div>
          {list.map((x, i) => (
            <button
              key={x.id}
              className={i === idx ? "active" : ""}
              onClick={() => {
                move(i);
                show(false);
                play(true);
              }}
            >
              {i + 1} · {x.word}
            </button>
          ))}
        </Modal>
      )}
    </div>
  );
}
