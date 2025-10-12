// src/api/http.ts
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5179";

function buildUrl(path: string, q?: Record<string, any>) {
  const u = new URL(path.replace(/^\/+/, ""), API_BASE + "/");
  if (q) {
    for (const [k, v] of Object.entries(q)) {
      if (v !== undefined && v !== null && v !== "") u.searchParams.set(k, String(v));
    }
  }
  return u.toString();
}

async function handle(res: Response) {
  if (res.status === 404) {
    // chuẩn hóa 404 thành cấu trúc ok/data để UI không crash
    return { ok: true, data: [] };
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}${text ? `: ${text}` : ""}`);
  }
  return await res.json();
}

export default {
  async get(path: string, query?: Record<string, any>) {
    const res = await fetch(buildUrl(path, query), { method: "GET" });
    return handle(res);
  },
};
