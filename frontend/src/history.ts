import { unique } from "./model.ts";
export function intervals(s) {
  let a = s.split(/[,，]/).map(Number);
  if (
    a.length < 2 ||
    a[0] !== 0 ||
    a.some(
      (x, i) =>
        !Number.isInteger(x) || x < 0 || x > 3650 || (i && a[i - 1] >= x),
    )
  )
    throw Error("请从 0 开始填写递增的整数天数");
  return a;
}
export function history(events, days) {
  let map = new Map();
  for (let e of events) {
    if (e.done === false) continue;
    let a = map.get(e.wid) || {
      first: e.time,
      level: 0,
      correct: 0,
      mistakes: 0,
      reviews: 0,
    };
    a.last = e.time;
    if (e.ok !== undefined) {
      a.reviews++;
      if (e.ok) {
        a.correct++;
        a.level = Math.min(days.length - 1, a.level + 1);
      } else {
        a.mistakes++;
        a.level = 0;
      }
    }
    if (!a.due || e.ok !== undefined) {
      let d = new Date(e.time);
      d.setDate(d.getDate() + days[a.level]);
      a.due = d.setHours(0, 0, 0, 0);
    }
    map.set(e.wid, a);
  }
  return map;
}
export function stats(events, len = 1) {
  let start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - len + 1);
  let a = events.filter((e) => e.time >= +start),
    dict = a.filter((e) => e.kind === "单词听写");
  return {
    n: unique(a.filter((e) => e.done !== false).map((e) => e.wid)).length,
    seconds: Math.floor(a.reduce((n, e) => n + (e.ms || 0), 0) / 1000),
    reviews: a.filter((e) => e.kind === "智能复习").length,
    accuracy: dict.length
      ? Math.round((100 * dict.filter((e) => e.ok).length) / dict.length) + "%"
      : "—",
    errors: unique(a.filter((e) => e.ok === false).map((e) => e.wid)).length,
  };
}
