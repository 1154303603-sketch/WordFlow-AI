import { useEffect, useRef, useState } from "react";
import { api } from "./service";
export function Recorder({ text, advance }) {
  const ref = useRef<MediaRecorder>(null),
    [busy, set] = useState(false),
    [url, show] = useState(""),
    [msg, say] = useState("");
  useEffect(
    () => () => {
      ref.current?.stream.getTracks().forEach((t) => t.stop());
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function record() {
    if (busy) {
      ref.current?.stop();
      return;
    }
    if (!window.MediaRecorder || !navigator.mediaDevices)
      return say("设备不支持录音，请使用 HTTPS 或 localhost 和新版浏览器");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let r = (ref.current = new MediaRecorder(stream)),
        parts = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        show(URL.createObjectURL(new Blob(parts, { type: r.mimeType })));
        set(false);
        say("");
      };
      r.start();
      set(true);
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 30000);
    } catch {
      say("录音失败，请检查麦克风授权");
    }
  }
  async function score() {
    if (
      !confirm("同意将这段录音和英文文本发送给当前服务器及其配置的评分服务？")
    )
      return;
    try {
      let reader = new FileReader();
      reader.onload = async () => {
        try {
          const a = await api("score", { text, audio: reader.result });
          say(
            "准确度 " +
              a.accuracy +
              " · 完整度 " +
              a.completeness +
              " · 重音 " +
              a.stress +
              " · 流畅度 " +
              a.fluency +
              "　" +
              a.feedback,
          );
        } catch (e) {
          say(e.message);
        }
      };
      reader.readAsDataURL(await (await fetch(url)).blob());
    } catch (e) {
      say(e.message);
    }
  }
  return (
    <>
      <footer>
        <button className="primary" onClick={record}>
          {busy ? "停止录音" : "开始录音"}
        </button>
        {url && !busy && (
          <>
            <audio src={url} controls />
            <button onClick={score}>上传并评分</button>
          </>
        )}
        <button onClick={advance}>下一题</button>
      </footer>
      <p>{msg || "录音默认仅在本地回听。声学评分需配置服务并授权上传。"}</p>
    </>
  );
}
