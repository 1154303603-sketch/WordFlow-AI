export async function api(path, body = {}) {
  let r = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(path === "generate" ? 310000 : 40000),
  });
  let data = await r.json();
  if (!r.ok) throw Error(data.error || "连接失败");
  return data;
}
