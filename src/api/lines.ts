// src/api/lines.ts
import http from "./http";

const base = "/lines";

export default {
  async list() {
    const r = await http.get(`${base}`);
    return r.data;
  },
  async byCode(code: string) {
    const r = await http.get(`${base}/${encodeURIComponent(code)}`);
    return r.data;
  },
  async stations(code: string) {
    const r = await http.get(`${base}/${encodeURIComponent(code)}/stations`);
    return r.data;
  },
  async termini(code: string) {
    const r = await http.get(`${base}/${encodeURIComponent(code)}/start-end`);
    return r.data;
  },
};
