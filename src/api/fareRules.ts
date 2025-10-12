// src/api/fareRules.ts
import http from "./http";

const base = "/fare-rules";

export default {
  async list() {
    const r = await http.get(`${base}`);
    return r.data;
  },
  async byCode(code: string) {
    const r = await http.get(`${base}/code/${encodeURIComponent(code)}`);
    return r.data;
  },
  async activeOn(on: string) {
    const r = await http.get(`${base}/active`, { on });
    return r.data;
  },
};
