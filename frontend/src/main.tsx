import { createRoot } from "react-dom/client";
import {
  expand,
  compact,
  planFor,
  book,
  standardBook,
  migratePlan,
  textbook,
  banks,
} from "./catalog";
import { useEffect, useState, useMemo, useRef } from "react";
import { Header, Home } from "./ui";
import { defaults, seed, selectWords, uid, valid, groups } from "./model";
import { Stage, Plan, full } from "./reading";
import { Detail, Library } from "./library";
import { Quiz } from "./quiz";
import { AI } from "./ai";
import { Grammar } from "./grammar";
import { Settings, Report } from "./report";
import { history, intervals, stats } from "./history";
import { speak, stop } from "./audio";
import { api } from "./service";
import "./style.css";
const device = (localStorage.device ||= uid());
function useLocal(key, fallback): any {
  let [v, set] = useState(
    () => JSON.parse(localStorage.getItem(key) || "null") ?? fallback,
  );
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      alert("本机存储空间不足，请及时导出数据");
    }
  }, [v]);
  return [v, set];
}
function App() {
  let [savedWords, store] = useLocal("words", seed),
    [settings, update] = useLocal("settings", {
      goal: 30,
      days: "0,1,3,7,14,30",
      tts: false,
    }),
    [events, record] = useLocal("events", []),
    [storedPlan, change] = useLocal("plan", planFor(banks[0], defaults)),
    [dark, toggle] = useLocal("dark", false);
  const plan = useMemo(() => migratePlan(storedPlan), [storedPlan]);
  const words = useMemo(() => expand(savedWords), [savedWords]);
  const sentWords = useRef(null);
  const [page, set] = useState(0),
    [stage, start] = useState(null),
    [word, detail] = useState(null),
    [quiz, practice] = useState<number>(null),
    [initial, init] = useState({}),
    [status, say] = useState("等待同步");
  useEffect(() => {
    document.body.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    let active = true,
      dirty = true;
    async function sync() {
      let since = Number(localStorage.synced || 0);
      try {
        await api("sync", {
          device,
          words: sentWords.current === words ? undefined : words,
          events: events.slice(since),
        });
        if (active) {
          sentWords.current = words;
          dirty = false;
          localStorage.synced = events.length;
          say(
            location.hostname === "wordflow.local"
              ? "已保存至本机 SQLite 数据库"
              : "词库和学习记录已同步至当前服务器",
          );
        }
      } catch {
        if (active) say("离线使用中 · 重连后自动同步");
      }
    }
    sync();
    window.addEventListener("online", sync);
    let timer = setInterval(() => {
      if (dirty || Number(localStorage.synced) !== events.length) sync();
    }, 30000);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("online", sync);
    };
  }, [events, words]);
  function library(a) {
    store(compact(a));
    if (a.length && !a.some((w) => groups.every((k) => w[k] === plan[k]))) {
      let w = a[0];
      change({
        ...plan,
        ...Object.fromEntries([...groups, "theme"].map((k) => [k, w[k]])),
        start: 1,
      });
    }
  }
  let map = history(events, intervals(settings.days)),
    due = words.filter((w) => map.get(w.id)?.due <= Date.now()),
    errors = words.filter((w) => map.get(w.id)?.mistakes).map((w) => w.id);
  let p = { ...plan, tts: settings.tts },
    list = useMemo(() => selectWords(words, p), [words, plan]);
  function log(w, kind, ok, ms = 0, done = true) {
    let e = { id: uid(), time: Date.now(), wid: w.id, kind, ok, ms, done };
    record((a) => a.concat(e));
  }
  function go(i) {
    stop();
    init({});
    set(i);
    window.scrollTo(0, 0);
  }
  function begin() {
    try {
      valid(p);
      if (!list.length) throw Error("当前范围没有单词，请调整计划");
      stop();
      if (!document.fullscreenElement) full();
      start(list);
    } catch (e) {
      alert(e);
    }
  }
  const sound = (w, accent = p.accent) => speak(w, { ...p, accent });
  if (stage)
    return (
      <Stage
        plan={p}
        list={stage}
        log={log}
        exit={() => {
          if (document.fullscreenElement) full();
          start(null);
        }}
      />
    );
  function useUnit(w) {
    change(planFor(w, plan));
    go(1);
  }
  function pickBank(name) {
    const row = words.find((w) => w.book === name);
    if (!row) return alert("此词库已清空");
    change(planFor(row, plan));
    if (name === textbook) go(1);
  }
  const units = Array.from(
    new Set(
      words
        .filter(
          (w) =>
            w.book === plan.book &&
            w.grade === plan.grade &&
            w.volume === plan.volume,
        )
        .map((w) => w.unit),
    ),
  );
  function nextGroup() {
    change({
      ...plan,
      start: 1,
      unit: units[(units.indexOf(plan.unit) + 1) % units.length],
    });
  }
  const common = {
    nextGroup: units.length > 1 ? nextGroup : null,
    pickBank,
    useUnit,
    words,
    plan: p,
    practice,
    start: begin,
    detail,
    sound,
  };
  return (
    <>
      <Header p={page} go={go} dark={dark} toggle={() => toggle(!dark)} />
      <main>
        {
          [
            <Home
              {...common}
              go={go}
              words={list}
              stats={stats(events)}
              goal={settings.goal}
              due={due.length}
            />,
            <Plan {...common} change={change} />,
            <Library {...common} change={library} errors={errors} />,
            <AI
              current={list}
              initial={initial}
              words={words}
              change={library}
              summary={{ ...stats(events, 7), due: due.map((w) => w.word) }}
            />,
            <Grammar
              ai={(task, text) => {
                go(3);
                init({ task, text });
              }}
            />,
            <Report {...{ events, words, map, due, practice }} />,
            <Settings
              {...{ settings, update, status, words, device }}
              restore={(b) => {
                if (!b.words) throw Error("未找到备份");
                library(b.words);
                localStorage.synced = 0;
                record(b.events.sort((a, b) => a.time - b.time));
              }}
            />,
          ][page]
        }
      </main>
      {word && (
        <Detail
          {...common}
          w={word}
          close={() => {
            stop();
            detail(null);
          }}
        />
      )}
      {quiz !== null && (
        <Quiz
          kind={quiz}
          words={
            quiz === 5
              ? due
              : quiz === 6
                ? words.filter((w) => w.similar)
                : list
          }
          plan={p}
          log={log}
          close={() => {
            stop();
            practice(null);
          }}
        />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if (location.hostname !== "wordflow.local" && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(console.warn);
window.speechSynthesis?.getVoices();
