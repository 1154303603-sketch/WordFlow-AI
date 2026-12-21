import context from "./context.json" with { type: "json" };
import { correct, normalizeIPA } from "./pronunciation.ts";
import { thematicWords, textbook } from "./textbooks.ts";
export { textbook };
import data from "./gk.json" with { type: "json" };
import { seed, groups, key, type Word } from "./model.ts";
import standard from "./standard.json" with { type: "json" };
export const book = "高考词汇",
  standardBook = "高中课标词汇",
  legacyBook = "高中词汇 · ECDICT";
export const levels = ["义务教育衔接", "必修", "选择性必修"];
const examples = `visitor|a regular visitor|Every visitor gets a map at the gate.
entrance|the main entrance|Meet me at the main entrance after lunch.
relief|a sense of relief|I felt a sense of relief when I found my keys.
somehow|somehow manage to|Somehow we managed to finish on time.
heritage|cultural heritage|We should protect our cultural heritage.
bored|be bored with|I was bored with the same old routine.
cure|a cure for|Scientists are looking for a cure for the disease.
treatment|receive treatment|The injured bird received treatment.
concentrate|concentrate on|Music helps me concentrate on my work.
absolutely|absolutely right|You are absolutely right about the date.
occasion|on this occasion|On this occasion we took the train.
sheet|a sheet of paper|Fold a sheet of paper in half.
annual|an annual event|Our annual sports day is in May.
march|march through|We watched the band march through town.
flexible|a flexible schedule|Our club has a flexible schedule.
proposal|make a proposal|Our proposal won the support of the class.
movement|a sudden movement|A sudden movement caught my eye.
external|external factors|External factors can affect the result.
generous|be generous with|She is generous with her time.
studio|an art studio|We visited an art studio on Friday.
romantic|a romantic story|The film tells a romantic story.
poetry|read poetry|We read poetry aloud in class.
authority|have the authority to|Only the director has the authority to sign.
teenager|as a teenager|My father learned to swim as a teenager.
chain|the food chain|Every animal has a place in the food chain.
independent|independent learning|The project encourages independent learning.
downtown|go downtown|We went downtown by bus.
despite|despite the rain|Despite the rain, we went for a walk.
package|a small package|A small package arrived this morning.
lap|on her lap|The kitten slept on her lap.
why|explain why|Can you explain why the sky is blue?
fifth|the fifth floor|Our classroom is on the fifth floor.
seem|seem to|You seem to enjoy reading.
sunny|a sunny day|We went hiking on a sunny day.
invite|invite friends|I want to invite my friends to dinner.
break|take a break|Let us take a short break.
dark|after dark|The park closes after dark.
village|a small village|My grandparents live in a small village.
colour|a bright colour|What colour is your bike?
pass|pass the exam|I hope to pass the exam.
speaker|a guest speaker|A guest speaker visited our school.
and|you and I|You and I can work together.
mountain|climb a mountain|We climbed a mountain last spring.
hamburger|a hamburger|I had a hamburger for lunch.
right|the right answer|How did you find the right answer?
notice|a school notice|I read the notice on the wall.
full|be full of|The garden is full of flowers.
hospital|a local hospital|My aunt works at a local hospital.
these|these days|These books are mine.
sir|excuse me, sir|Excuse me, sir, is this your bag?
quarter|a quarter of|A quarter of the students cycle to school.
bathroom|in the bathroom|The towels are in the bathroom.
toy|a toy car|My brother has a toy car.
chair|an empty chair|There is an empty chair by the door.
lead|lead the way|Please lead the way to the station.
European|a European country|Italy is a European country.
down|sit down|Please sit down and open your book.
policy|school policy|The school policy has changed.
manager|a team manager|The manager thanked the team.
a|a new friend|I made a new friend at school.
ability|the ability to learn|Practice improves your ability to listen.
able|be able to|We are able to solve the problem together.
about|talk about|We often talk about our future plans.
above|above the clouds|The sun rose above the hills.
abroad|study abroad|My sister wants to study abroad.
absent|be absent from|He was absent from school yesterday.
accent|a local accent|She speaks with a local accent.
accept|accept an invitation|I was happy to accept her invitation.
accident|by accident|I found the old photo by accident.
ache|a dull ache|I felt a dull ache in my knee.
achieve|achieve a goal|Daily practice helped me achieve my goal.
across|walk across|We walked across the bridge.
act|act quickly|We must act quickly to save water.
action|take action|Our class decided to take action.
active|take an active part in|She takes an active part in class discussions.
activity|outdoor activity|Hiking is my favorite outdoor activity.
add|add to|Please add your name to the list.
address|email address|Please check your email address.
advantage|take advantage of|Make sure you take advantage of the library.
advertisement|an advertisement for|I saw an advertisement for a summer camp.
advice|a piece of advice|My teacher gave me some useful advice.
advise|advise someone to do something|I advise you to read the question twice.
afford|afford to do something|We cannot afford to waste time.
afraid|be afraid of|Do not be afraid of making mistakes.
after|after school|We play basketball after school.
afternoon|in the afternoon|Our club meets every Friday afternoon.
again|try again|Take a deep breath and try again.
against|lean against|He leaned against the wall.
age|at the age of|I started swimming at the age of six.`;
const lessons = new Map(
  examples.split("\n").map((x) => {
    let [word, phrase, example] = x.split("|");
    return [word, { phrase, example }] as const;
  }),
);
const positions = [0, 0];
export const catalog: Word[] = data.map((row) => {
  const [word, pos, cn, phonetic] = row.map(String),
    level = Number(row[4]);
  const n = Math.floor(positions[level]++ / 30) + 1;
  const sample = seed.find((w) => w.word === word);
  return {
    id: "gk-" + word.toLowerCase(),
    book,
    grade: "高中通用",
    volume: level ? "进阶词汇" : "基础词汇",
    unit: "第 " + String(n).padStart(2, "0") + " 组",
    theme: level ? "Extension" : "Foundation",
    word,
    pos,
    cn,
    phonetic,
    source: "ECDICT · npm 0.0.4 · gk 标签（节选整理）",
    category:
      pos === "adj."
        ? "重点形容词"
        : pos === "adv."
          ? "重点副词"
          : /^v[ti]?\./.test(pos)
            ? "重点动词"
            : "高中词汇",
    ...lessons.get(word),
    ...(sample
      ? {
          example: sample.example,
          phrase: sample.phrase,
          similar: sample.similar,
          synonym: sample.synonym,
          focus: sample.focus,
          error: sample.error,
        }
      : {}),
  };
});
const oldGroups = new Map(catalog.map((w) => [w.id, w.unit]));
export const curriculum: Word[] = standard.map(
  ([word0, level, head, pos, cn, phonetic]) => {
    const word = String(word0),
      volume = levels[Number(level)];
    const sample = seed.find((w) => w.word === word);
    return {
      id: "std-" + word,
      word,
      book: standardBook,
      grade: "2025 修订",
      volume,
      unit: "",
      theme: ["Foundation", "Required", "Extension"][Number(level)],
      pos: String(pos),
      cn: String(cn),
      phonetic: String(phonetic),
      headword: String(head),
      category: "课标词汇",
      source:
        "普通高中英语课程标准（2017 年版 2025 年修订）附录 2 · 释义由 ECDICT 及教学整理提供",
      ...lessons.get(word),
      ...(sample ? { example: sample.example, phrase: sample.phrase } : {}),
    };
  },
);
// Distribute consecutive alphabetic neighbors across groups, then vary the order within each group.
function mixVolumes(rows: Word[], volumes: string[]): Word[] {
  return volumes.flatMap((volume) => {
    const a = rows.filter((w) => w.volume === volume);
    const groups = Array.from(
      { length: Math.ceil(a.length / 30) },
      () => [] as Word[],
    );
    a.forEach((w, i) => groups[i % groups.length].push(w));
    return groups.flatMap((g, n) => {
      let state = 2025 + n;
      for (let i = g.length - 1; i > 0; i--) {
        state = (state * 16807) % 2147483647;
        const j = state % (i + 1);
        [g[j], g[i]] = [g[i], g[j]];
      }
      return g.map((w) => ({
        ...w,
        unit: "第 " + String(n + 1).padStart(2, "0") + " 组",
      }));
    });
  });
}
function enrich(w: Word): Word {
  const [phrase, example, id] = context[w.word] || [];
  return {
    ...correct(w),
    phrase: w.phrase || phrase,
    example: w.example || example,
    credit: w.example
      ? w.credit
      : id
        ? "Tatoeba CC0 · https://tatoeba.org/en/sentences/show/" + id
        : "WordFlow 教学例句",
  };
}
export const banks: Word[] = [
  ...mixVolumes(curriculum, [levels[1], levels[2], levels[0]]),
  ...mixVolumes(catalog, ["基础词汇", "进阶词汇"]),
].map(enrich);
export const materials: Word[] = thematicWords(banks);
const builtins = [...banks, ...materials];
const byId = new Map(builtins.map((w) => [w.id, w]));
export function migratePlan(p) {
  return p.book === legacyBook ? { ...p, book } : p;
}

// Previously saved arrays contain only user-managed words. Store built-in edits separately.
export function expand(state) {
  const legacy = Array.isArray(state),
    custom = legacy ? state : state.custom,
    removed = new Set(legacy ? [] : state.removed);
  const existing = new Set(custom.map(key));
  const edits = new Map<string, Word>();
  const personal: Word[] = [];
  for (const w of custom) {
    if (byId.has(w.id)) {
      const base = byId.get(w.id);
      edits.set(
        w.id,
        w.book === legacyBook
          ? {
              ...w,
              book,
              unit:
                oldGroups.get(w.id) === w.unit && base.volume === w.volume
                  ? base.unit
                  : w.unit,
            }
          : w,
      );
    } else personal.push(w);
  }
  for (const w of builtins) {
    const edited = edits.get(w.id);
    if (edited)
      personal.push({
        ...edited,
        phrase: edited.phrase || w.phrase,
        example: edited.example || w.example,
        phonetic:
          !edited.phonetic || /[\\^є]/.test(edited.phonetic)
            ? w.phonetic
            : normalizeIPA(edited.phonetic),
      });
    else if (!removed.has(w.id) && !existing.has(key(w))) personal.push(w);
  }
  return personal;
}
export function compact(words) {
  const ids = new Set(words.map((w) => w.id));
  return {
    custom: words.filter(
      (w) =>
        byId.get(w.id) !== w &&
        JSON.stringify(byId.get(w.id)) !== JSON.stringify(w),
    ),
    removed: builtins.filter((w) => !ids.has(w.id)).map((w) => w.id),
  };
}
export function matchRows(words, q, filters, wrong, errors) {
  const term = q.trim().toLowerCase(),
    bad = new Set(errors);
  const exact = [],
    prefix = [],
    other = [];
  for (const w of words) {
    if (
      (wrong && !bad.has(w.id)) ||
      !Object.entries(filters).every(
        ([k, v]: any) =>
          v === "全部" || (k === "category" ? w[k]?.includes(v) : w[k] === v),
      )
    )
      continue;
    const word = w.word.toLowerCase();
    if (!term || word === term) exact.push(w);
    else if (word.startsWith(term)) prefix.push(w);
    else if (
      [
        "word",
        "cn",
        "headword",
        "phrase",
        "notes",
        "example",
        "en",
        "derived",
        "synonym",
      ].some((k) => w[k]?.toLowerCase().includes(term))
    )
      other.push(w);
  }
  return [...exact, ...prefix, ...other];
}
export function planFor(w, previous) {
  return {
    ...previous,
    ...Object.fromEntries([...groups, "theme"].map((k) => [k, w[k]])),
    start: 1,
    count: 30,
    order: "正序",
  };
}
export function ipa(w, accent = "美式") {
  return normalizeIPA((accent === "英式" ? w.uk : w.us) || w.phonetic || "");
}
