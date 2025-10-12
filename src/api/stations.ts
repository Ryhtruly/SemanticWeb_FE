// src/api/stations.ts
import http from "./http";

const base = "/stations";

export default {
  async list() {
    const r = await http.get(`${base}`);
    return r.data;
  },
  async byCode(code: string) {
    const r = await http.get(`${base}/code/${encodeURIComponent(code)}`);
    return r.data;
  },
  async search(q: string) {
    const r = await http.get(`${base}/search`, { q });
    return r.data;
  },
  async byLine(lineCode: string) {
    const r = await http.get(`${base}/by-line/${encodeURIComponent(lineCode)}`);
    return r.data;
  },
};
