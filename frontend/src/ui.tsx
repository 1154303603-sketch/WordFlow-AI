import { book, standardBook, textbook, ipa } from "./catalog";
import { useState } from "react";
import {
  House,
  BookOpen,
  Library,
  Sparkles,
  GraduationCap,
  ChartNoAxesColumn,
  Settings,
  Volume2,
  X,
  ChevronRight,
  Sun,
  Moon,
  Play,
  Headphones,
  ScanEye,
  Shuffle,
  Mic,
  ArrowRight,
  CalendarDays,
  Clock3,
  BookMarked,
} from "lucide-react";
export const pages = [
  "首页",
  "早读",
  "词库",
  "AI 学习",
  "语法",
  "学习报告",
  "设置",
];
export const drills = [
  "随机抽查",
  "遮挡记忆",
  "单词听写",
  "语音跟读",
  "词汇接龙",
  "智能复习",
  "单词辨析",
];
export function Header({ p, go, dark, toggle }) {
  return (
    <header>
      <nav>
        <strong onClick={() => go(0)}>
          <img width="39" src="/icon.svg" />
          WordFlow <em>AI</em>
        </strong>
        <section>
          {[
            House,
            BookOpen,
            Library,
            Sparkles,
            GraduationCap,
            ChartNoAxesColumn,
            Settings,
          ].map((Icon, i) => (
            <button
              key={i}
              className={i === p ? "active" : ""}
              onClick={() => go(i)}
            >
              <Icon />
              {pages[i]}
            </button>
          ))}
        </section>
        <button aria-label="切换主题" onClick={toggle}>
          {dark ? <Sun /> : <Moon />}
        </button>
      </nav>
    </header>
  );
}
export function Modal({ title, close, children }) {
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <article role="dialog">
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </article>
    </div>
  );
}
export function Field({
  label,
  v,
  set,
  options,
  type = "text",
  ...props
}: any) {
  return (
    <label>
      {label}
      {options ? (
        <select value={v} onChange={(e) => set(e.target.value)}>
          {options.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          value={v ?? ""}
          onChange={(e) =>
            set(type === "number" ? Number(e.target.value) : e.target.value)
          }
          {...props}
        />
      )}
    </label>
  );
}
export function WordLabel({ w, detail }) {
  return (
    <div className="word-label">
      <button onClick={() => detail(w)}>{w.word}</button>
      {w.phrase && <small>{w.phrase}</small>}
    </div>
  );
}
export function BankSwitch({ active, pick }) {
  return (
    <div className="banks" role="group" aria-label="选择词库">
      {[standardBook, book, textbook].map((name, i) => (
        <button
          key={name}
          aria-pressed={active === name}
          className={active === name ? "active" : ""}
          onClick={() => pick(name)}
        >
          {i ? <GraduationCap /> : <BookOpen />}
          {i === 2 ? "教材单元" : name}
        </button>
      ))}
    </div>
  );
}
export function Home({
  nextGroup,
  pickBank,
  go,
  plan,
  start,
  practice,
  words,
  detail,
  sound,
  stats,
  goal,
  due,
}) {
  let date = new Date(),
    h = date.getHours();
  return (
    <>
      <div className="row welcome">
        <h1>
          {h < 6 ? "夜深了" : h < 12 ? "早上好" : h < 18 ? "下午好" : "晚上好"}
          ，今天一起学英语吧
        </h1>
        <span>
          <CalendarDays />
          {date.toLocaleDateString("zh-CN", {
            year: "numeric",
            month: "long",
            day: "numeric",
            weekday: "long",
          })}
        </span>
      </div>
      <div className="hero">
        <BankSwitch active={plan.book} pick={pickBank} />

        <h1>
          {plan.unit} <b>{plan.theme}</b>
        </h1>
        <p>
          {plan.book}　·　{plan.grade}　·　{plan.volume}
        </p>
        <span>
          <BookOpen /> {words.length} 个单词　 <Headphones /> {plan.mode}
        </span>
        <footer>
          <button className="primary" onClick={start}>
            <Play fill="currentColor" />
            开始早读
          </button>
          {nextGroup && <button onClick={nextGroup}>下一组</button>}
          <button onClick={() => go(1)}>
            调整计划
            <ChevronRight />
          </button>
        </footer>
      </div>
      <div className="dashboard">
        <div>
          <article>
            <div className="row">
              <h2>快捷练习</h2>
              <button onClick={() => go(1)}>
                全部练习
                <ChevronRight />
              </button>
            </div>
            <div className="tiles">
              {[Shuffle, ScanEye, Headphones, Mic].map((I, i) => (
                <button key={i} onClick={() => practice(i)}>
                  <i>
                    <I />
                  </i>
                  {drills[i]}
                </button>
              ))}
            </div>
          </article>
          <article>
            <div className="row">
              <h2>早读词汇</h2>
              <button onClick={() => go(2)}>
                进入词库
                <ChevronRight />
              </button>
            </div>
            {words.slice(0, 5).map((w) => (
              <div className="word" key={w.id}>
                <WordLabel w={w} detail={detail} />
                <span className="ipa">{ipa(w, plan.accent)}</span>
                <div>
                  {w.pos} {w.cn}
                </div>
                <button aria-label="发音" onClick={() => sound(w)}>
                  <Volume2 />
                </button>
              </div>
            ))}
          </article>
        </div>
        <div>
          <article>
            <div className="row">
              <h2>今日进度</h2>
              <button onClick={() => go(5)}>
                学习报告
                <ChevronRight />
              </button>
            </div>
            <div className="progress">
              <div
                className="ring"
                style={{
                  background:
                    "conic-gradient(#496bfa " +
                    Math.min((stats.n / goal) * 100, 100) +
                    "%,var(--soft) 0)",
                }}
              >
                <div>
                  <b>
                    {stats.n}
                    <small> / {goal}</small>
                  </b>
                  学习单词
                </div>
              </div>
              <div>
                <p>
                  <Clock3 /> 朗读时长
                </p>
                <b>
                  {Math.floor(stats.seconds / 60)} 分 {stats.seconds % 60} 秒
                </b>
                <p>
                  <BookMarked /> 待复习
                </p>
                <b>{due} 个单词</b>
              </div>
            </div>
            <button className="wide" onClick={() => practice(5)}>
              开始复习 <ArrowRight />
            </button>
          </article>
          <article>
            <h2>
              <Sparkles /> AI 学习助手
            </h2>
            <p>用本单元词汇生成语境短文，边读边记。</p>
            <button className="wide" onClick={() => go(3)}>
              进入 AI 学习 <ArrowRight />
            </button>
          </article>
        </div>
      </div>
    </>
  );
}
