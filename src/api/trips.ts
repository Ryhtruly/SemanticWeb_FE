// src/api/trips.ts
import http from "./http";

const base = "/trips";

export default {
  async list() {
    const r = await http.get(`${base}`);
    return r.data;
  },
  async byTime(from: string, to: string) {
    const r = await http.get(`${base}/by-time`, { from, to });
    return r.data;
  },
  async startEnd(tripCode: string) {
    const r = await http.get(`${base}/${encodeURIComponent(tripCode)}/start-end`);
    return r.data;
  },
};
