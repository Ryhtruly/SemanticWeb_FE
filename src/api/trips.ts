// src/api/trips.ts
import http from "./http";

const base = "/trips";

export default {
  async list() {
    const r = await http.get(`${base}`);
    return r.data; // { ok, data }
  },

  async byLine(lineCode: string) {
    const r = await http.get(`${base}/by-line/${encodeURIComponent(lineCode)}`);
    return r.data;
  },

  async byTime(fromISO: string, toISO: string) {

    const q = new URLSearchParams({ from: fromISO, to: toISO }).toString();
    const r = await http.get(`${base}/by-time?${q}`);
    return r.data;
  },

  async search(fromStation: string, toStation: string, date: string) {
    const q = new URLSearchParams({ fromStation, toStation, date }).toString();
    const r = await http.get(`${base}/search?${q}`);
    return r.data;
  },

  async startEnd(tripCode: string) {
    const r = await http.get(`${base}/${encodeURIComponent(tripCode)}/start-end`);
    return r.data;
  },
};
