export function stripAccents(s: string) {
  return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
export function norm(s: string) {
  return stripAccents(s).toLowerCase().replace(/\s+/g, " ").trim();
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
export function shiftISO(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// “hôm nay / hôm qua / ngày mai”
export function parseVietnameseDateWord(s: string): string | null {
  const S = norm(s);
  if (/\b(hom nay|today)\b/.test(S)) return todayISO();
  if (/\b(hom qua|yesterday)\b/.test(S)) return shiftISO(-1);
  if (/\b(ngay mai|tomorrow)\b/.test(S)) return shiftISO(1);
  return null;
}

// YYYY-MM-DD | DD/MM/YYYY | DD-MM-YYYY
export function parseDateLoose(s: string): string | null {
  const m1 = s.match(/\b(\d{4})[-/](\d{2})[-/](\d{2})\b/); // yyyy-mm-dd
  if (m1) return `${m1[1]}-${m1[2]}-${m1[3]}`;
  const m2 = s.match(/\b(\d{2})[-/](\d{2})[-/](\d{4})\b/); // dd-mm-yyyy
  if (m2) return `${m2[3]}-${m2[2]}-${m2[1]}`;
  return null;
}

// Khoảng ngày “… từ 2025-09-10 đến 2025-09-14”
export function extractDateRange(raw: string): { from?: string; to?: string } {
  const r1 = raw.match(/(tu|from)\s+(\d{4}[-/]\d{2}[-/]\d{2}).*(den|to)\s+(\d{4}[-/]\d{2}[-/]\d{2})/i);
  if (r1) return { from: parseDateLoose(r1[2])!, to: parseDateLoose(r1[4])! };
  const r2 = raw.match(/(tu|from)\s+(\d{2}[-/]\d{2}[-/]\d{4}).*(den|to)\s+(\d{2}[-/]\d{2}[-/]\d{4})/i);
  if (r2) return { from: parseDateLoose(r2[2])!, to: parseDateLoose(r2[4])! };
  return {};
}

export function extractLineCode(s: string): string | null {
  const m = s.match(/\b(l|line|tuyen)\s*[_ ]?(\d+)\b/i);
  return m ? `L${m[2]}` : null;
}

export function extractTripCode(raw: string): string | null {
  const m = raw.match(/\bTRIP-\d{3,4}\b/i);
  return m ? m[0].toUpperCase() : null;
}

// Đổi ISO có offset/Z → “naive local” yyyy-mm-ddTHH:mm:ss cho backend
export function toLocalNaiveISO(dt: string) {
  try {
    if (!/\dT\d/.test(dt)) return dt;
    const d = new Date(dt);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  } catch { return dt; }
}

// ✅ ĐÃ SỬA: Thêm lineCode vào đây để hết lỗi bên useAsk.ts
export type Station = { 
  id?: string; 
  code?: string; 
  label?: string; 
  name?: string;
  lineCode?: string; 
};

export function buildStationIndex(list: Station[]) {
  const m = new Map<string, Station>();
  for (const s of list || []) {
    if (s.id) m.set(norm(s.id), s);
    if (s.label) m.set(norm(s.label), s);
    if (s.name) m.set(norm(s.name), s);
    if (s.code) m.set(norm(s.code), s);
  }
  return m;
}
export function findStation(text: string, idx: Map<string, Station>) {
  const key = norm(text || "");
  return idx.get(key) || null;
}