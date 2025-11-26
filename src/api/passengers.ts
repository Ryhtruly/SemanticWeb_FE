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
  // ✅ Đã thêm hàm này để sửa lỗi thiếu property 'topSpenders'
  async topSpenders(limit: number = 5) {
    const r = await http.get(`${base}/top-spenders`, { limit });
    return r.data;
  },
};