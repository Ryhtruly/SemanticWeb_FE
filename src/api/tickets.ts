// src/api/tickets.ts
import http from "./http";

const base = "/tickets";

export default {
  async list() {
    const r = await http.get(`${base}`);
    return r.data;
  },
  async byCode(code: string) {
    const r = await http.get(`${base}/code/${encodeURIComponent(code)}`);
    return r.data;
  },
  async byPassenger(pCode: string) {
    const r = await http.get(`${base}/by-passenger/${encodeURIComponent(pCode)}`);
    return r.data;
  },
  async byFare(fareCode: string) {
    const r = await http.get(`${base}/by-fare/${encodeURIComponent(fareCode)}`);
    return r.data;
  },
  async summary(from?: string, to?: string) {
    const r = await http.get(`${base}/sales`, { from, to });
    return r.data;
  },
};
