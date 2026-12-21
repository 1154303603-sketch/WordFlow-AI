let media: HTMLAudioElement, finish: () => void;
export function stop() {
  finish?.();
  media?.pause();
  window.speechSynthesis?.cancel();
}
export function speak(w, p, step = "英文", warn = alert): Promise<void> {
  stop();
  const text =
    w[{ 英文: "word", 中文: "cn", 搭配: "phrase", 例句: "example" }[step]];
  if (!text) return Promise.resolve();
  const uk = p.accent === "英式",
    lang = step === "中文" ? "zh-CN" : uk ? "en-GB" : "en-US";
  return new Promise((resolve) => {
    let done = false,
      started = false,
      t;
    const end = (finish = () => {
      clearTimeout(t);
      done = true;
      resolve();
    });
    const synth = () => {
      if (done || started) return;
      started = true;
      const engine = window.speechSynthesis;
      const fail = () => {
        if (!done)
          warn(
            "语音不可用，请安装本地中英文语音包或配置音频。已继续展示文字。",
          );
        end();
      };
      if (!engine) return fail();
      const voices = engine
        .getVoices()
        .filter(
          (v) =>
            v.localService && v.lang.toLowerCase().startsWith(lang.slice(0, 2)),
        );
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = Number(p.speed);
      u.voice = voices.find((v) => v.lang === lang) || voices[0] || null;
      u.onend = end;
      u.onerror = fail;
      engine.speak(u);
    };
    t = setTimeout(
      () => {
        if (!done) warn("语音超时");
        end();
      },
      Math.max(15000, text.length * 400),
    );
    const url =
      (step === "英文" && w[uk ? "audioUK" : "audioUS"]) ||
      ((p.tts || location.hostname === "wordflow.local") &&
        (p.tts ? "/tts?" : "/voice?") + new URLSearchParams({ text, lang }));
    function play(src, local = false) {
      const a = (media = new Audio(src));
      a.playbackRate = Number(p.speed);
      a.onended = end;
      let failed = false;
      const fallback = () => {
        if (done || failed) return;
        failed = true;
        if (
          !local &&
          location.hostname === "wordflow.local" &&
          !src.startsWith("/voice?")
        )
          play("/voice?" + new URLSearchParams({ text, lang }), true);
        else synth();
      };
      a.onerror = fallback;
      a.play().catch(fallback);
    }
    if (url) play(url);
    else synth();
  });
}
