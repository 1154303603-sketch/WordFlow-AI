import { book, standardBook, matchRows, textbook } from "./catalog";
import { useState, useMemo } from "react";
import { categories, columns, titles, groups, unique, validate } from "./model";
import { read, save } from "./io";
import { Field, BankSwitch, Modal, WordLabel } from "./ui";
import { Volume2 } from "lucide-react";
export function Library({
  words,
  change,
  plan,
  detail,
  sound,
  errors,
  useUnit,
}) {
  const [q, query] = useState(""),
    [filters, set] = useState({}),
    [edit, form] = useState<any>(),
    [wrong, toggle] = useState(false);
  const [page, setPage] = useState(0);
  const rows = useMemo(
    () => matchRows(words, q, filters, wrong, errors),
    [words, q, filters, wrong, errors],
  );
  const last = Math.max(0, Math.ceil(rows.length / 30) - 1),
    current = Math.min(page, last);
  const [az, sortAZ] = useState(false);
  const selected = filters["book"];
  const first = rows[0];
  const display = az
    ? [...rows].sort((a, b) => a.word.localeCompare(b.word, "en"))
    : rows;
  let blank = Object.fromEntries([...groups, "theme"].map((k) => [k, plan[k]]));
  return (
    <>
      <div className="row">
        <h1>本地词库 · {rows.length}</h1>
        <button className="primary" onClick={() => form(blank)}>
          ＋ 添加单词
        </button>
      </div>
      <article>
        <div className="row">
          <BankSwitch
            active={selected}
            pick={(name) => {
              set({ book: name });
              query("");
              toggle(false);
              setPage(0);
            }}
          />
          <button
            className={az ? "active" : ""}
            onClick={() => {
              sortAZ(!az);
              setPage(0);
            }}
          >
            按字母查词
          </button>
          {first && <button onClick={() => useUnit(first)}>本组早读 →</button>}
        </div>
        <p>
          {selected === textbook
            ? "人教版 2019 · 7 册 36 单元主题选词，非教材原词表。选择册别和单元后点本组早读。"
            : selected === standardBook
              ? "2025 修订版课标附录 2 · 原表标称 3,100 词，合并词头按一条计，整理为 3,099 条。"
              : selected === book
                ? "ECDICT 高考标签词 · 分为基础和进阶，非考频排名。"
                : "可选课标或高考词库，按册别筛选。点击任意词旁的组号即可安排早读。"}
        </p>
        <Field
          label="搜索英文、释义、搭配或笔记"
          v={q}
          set={(v) => {
            query(v);
            setPage(0);
          }}
        />
        <div className="grid">
          {[...groups, "category"].map((k) => (
            <Field
              key={k}
              label={k === "book" ? "教材 / 词库" : titles[columns.indexOf(k)]}
              options={[
                "全部",
                ...unique(
                  k === "category"
                    ? categories
                    : words
                        .filter((w) =>
                          groups
                            .slice(0, groups.indexOf(k))
                            .every(
                              (g) =>
                                !filters[g] ||
                                filters[g] === "全部" ||
                                filters[g] === w[g],
                            ),
                        )
                        .map((w) => w[k]),
                ),
              ]}
              v={filters[k] || "全部"}
              set={(v) => {
                setPage(0);
                let f = { ...filters, [k]: v };
                if (k !== "category")
                  for (const g of groups.slice(groups.indexOf(k) + 1))
                    delete f[g];
                set(f);
              }}
            />
          ))}
        </div>
        <footer>
          <button
            className={wrong ? "active" : ""}
            onClick={() => {
              toggle(!wrong);
              setPage(0);
            }}
          >
            错词本 · {errors.length}
          </button>
          <button
            onClick={() => {
              set({});
              query("");
              toggle(false);
              setPage(0);
            }}
          >
            清空筛选
          </button>
          <button onClick={() => document.getElementById("file").click()}>
            导入词库
          </button>
          <input
            hidden
            id="file"
            type="file"
            accept=".csv,.xlsx,.json"
            onChange={async (e) => {
              let file = e.target.files[0];
              e.target.value = "";
              if (file)
                try {
                  let a = validate(
                    (await read(file)).map((w) => ({ ...blank, ...w })),
                    words,
                  );
                  change(words.concat(a));
                  alert("导入 " + a.length + " 词");
                } catch (e) {
                  alert(e);
                }
            }}
          />
          {["csv", "xlsx", "json"].map((ext) => (
            <button
              key={ext}
              onClick={() => save(rows, "词库", ext).catch(alert)}
            >
              导出 {ext}
            </button>
          ))}
        </footer>
        <p>
          可导出示例作模板。仅导入有权使用的资料，高频数据需注明来源及口径。
        </p>
      </article>
      <article>
        <div className="row">
          <button disabled={!current} onClick={() => setPage(current - 1)}>
            上一页
          </button>
          <span>
            {current + 1} / {last + 1} 页 · 共 {rows.length} 词
          </span>
          <button
            disabled={current === last}
            onClick={() => setPage(current + 1)}
          >
            下一页
          </button>
        </div>
        {!rows.length && <p>没有匹配的词条，请调整查询条件。</p>}
        {display.slice(current * 30, current * 30 + 30).map((w) => (
          <div className="word" key={w.id}>
            <WordLabel w={w} detail={detail} />
            <button
              className="unit-link"
              title={w.book}
              onClick={() => useUnit(w)}
            >
              {w.volume} · {w.unit} ↗
            </button>
            <div>
              {w.pos} {w.cn}
            </div>
            <footer style={{ margin: 0 }}>
              <button aria-label="发音" onClick={() => sound(w)}>
                <Volume2 />
              </button>
              <button onClick={() => form(w)}>编辑</button>
            </footer>
          </div>
        ))}
      </article>
      {edit && (
        <Modal title="编辑词条" close={() => form(null)}>
          <datalist id="books">
            {["人教版", "外研版", "北师大版", "译林版"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </datalist>
          <div className="grid">
            {columns.map((k, i) => (
              <Field
                key={k}
                list={k === "book" ? "books" : undefined}
                label={titles[i]}
                v={edit[k]}
                set={(v) => form({ ...edit, [k]: v })}
              />
            ))}
          </div>
          <footer>
            <button
              className="primary"
              onClick={() => {
                try {
                  let [w] = validate(
                    [edit],
                    words.filter((w) => w.id !== edit.id),
                  );
                  change(
                    edit.id
                      ? words.map((old) =>
                          old.id === edit.id ? { ...w, id: old.id } : old,
                        )
                      : words.concat(w),
                  );
                  form(null);
                } catch (e) {
                  alert(e);
                }
              }}
            >
              保存词条
            </button>
            {edit.id && (
              <button
                onClick={() => {
                  if (confirm("删除 " + edit.word + "？")) {
                    change(words.filter((w) => w.id !== edit.id));
                    form(null);
                  }
                }}
              >
                删除
              </button>
            )}
          </footer>
        </Modal>
      )}
    </>
  );
}
export function Detail({ w, words, sound, close, detail }) {
  const [q, set] = useState("");
  return (
    <Modal title={w.word} close={close}>
      <footer>
        {["英式", "美式"].map((a, i) => (
          <button className="active" key={a} onClick={() => sound(w, a)}>
            <Volume2 />
            {a} {i ? w.us : w.uk}
          </button>
        ))}
      </footer>
      {w.phonetic && <p className="ipa">通用音标 {w.phonetic}</p>}
      <h2>{w.cn}</h2>
      <p>{w.example}</p>
      {["pos", "phrase", "derived"].map(
        (k) =>
          w[k] && (
            <button key={k} onClick={() => set(w[k])}>
              {titles[columns.indexOf(k)]} · {w[k]} ↗
            </button>
          ),
      )}
      {q && (
        <article>
          关联「{q}」
          {words
            .filter(
              (x) =>
                x !== w &&
                [x.pos, x.word, x.phrase, x.derived].some(
                  (s) => s && (s === q || q.split(" ").includes(s)),
                ),
            )
            .slice(0, 30)
            .map((x) => (
              <button
                key={x.id}
                onClick={() => {
                  set("");
                  detail(x);
                }}
              >
                {x.word} {x.cn}
              </button>
            ))}
          <p>仅显示前 30 个本地匹配词条</p>
        </article>
      )}
      <div className="grid">
        {columns.map((k, i) =>
          ![
            "phonetic",
            "pos",
            "word",
            "cn",
            "example",
            "phrase",
            "derived",
            "us",
            "uk",
          ].includes(k) && w[k] ? (
            <div key={k}>
              <small>{titles[i]}</small>
              {w[k]}
            </div>
          ) : null,
        )}
      </div>
    </Modal>
  );
}
