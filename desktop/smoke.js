(async () => {
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  async function click(label) {
    let b = [...document.querySelectorAll("button")].find(
      (b) => b.textContent.trim() === label,
    );
    if (!b) throw Error(label + " " + document.body.innerText);
    b.click();
    await delay(180);
  }
  let states = [];
  for (let l of [
    "早读",
    "词库",
    "AI 学习",
    "语法",
    "学习报告",
    "设置",
    "首页",
  ]) {
    await click(l);
    states.push(document.querySelector("h1")?.textContent);
  }
  let res = await fetch("/api/restore", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ device: localStorage.device }),
  });
  let db = await res.json();
  let voice = await fetch("/voice?text=hello&lang=en-US");
  let wave = await voice.arrayBuffer();
  let ended = 0;
  document.addEventListener("ended", () => ended++, true);
  const raw = window.Audio;
  window.Audio = function (...args) {
    let a = new raw(...args);
    a.addEventListener("ended", () => ended++);
    return a;
  };
  await click("开始早读");
  let first = document.querySelector(".stage h1").textContent;
  for (
    let i = 0;
    i < 65 && document.querySelector(".stage h1").textContent === first;
    i++
  )
    await delay(200);
  await delay(400);
  let next = document.querySelector(".stage h1").textContent;
  window.result = {
    ended,
    states,
    count: db.words?.length,
    voices: speechSynthesis
      .getVoices()
      .filter((v) => v.localService)
      .map((v) => v.lang),
    status: res.status,
    first,
    next,
    wave: wave.byteLength,
  };
})().catch((e) => (window.result = { error: String(e.stack) }));
