// src/api/passengers.ts
import http from "./http";

const base = "/passengers";

export default {
  async list() {
    const r = await http.get(`${base}`);
    return r.data;
  },
  async byCode(code: string) {
    const r = await http.get(`${base}/code/${encodeURIComponent(code)}`);
    return r.data;
  },
  async tickets(code: string) {
    const r = await http.get(`${base}/${encodeURIComponent(code)}/tickets`);
    return r.data;
  },
};
