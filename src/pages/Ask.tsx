import { useEffect, useMemo, useState } from "react";
import { Api } from "../api";

/** === Types cục bộ === */
type Station = { id: string; label?: string; name?: string; code?: string };
type AnyRow = Record<string, any>;

/** Helpers */
function stripAccents(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function norm(s: string) {
  return stripAccents(s).toLowerCase().replace(/\s+/g, " ").trim();
}
function todayISO() { return new Date().toISOString().slice(0, 10); }
function shiftDateISO(days: number) { const d = new Date(); d.setDate(d.getDate()+days); return d.toISOString().slice(0,10); }
function parseVietnameseDateWord(s: string): string | null {
  s = norm(s);
  if (/(hom nay|today)/.test(s)) return todayISO();
  if (/(ngay mai|tomorrow)/.test(s)) return shiftDateISO(1);
  if (/(hom qua|yesterday)/.test(s)) return shiftDateISO(-1);
  return null;
}
const VN_METHODS = [
  ["e-ticket", "eticket", "vé điện tử", "ve dien tu"],
  ["cash", "tiền mặt", "tien mat"],
  ["bank card", "thẻ", "the", "card", "thanh toan the"],
];
function detectMethod(text: string): string | null {
  const S = norm(text);
  for (const g of VN_METHODS) if (g.some((w) => S.includes(w))) return g[0];
  return null;
}

/** AutoTable */
function AutoTable({ rows }: { rows: AnyRow[] }) {
  if (!rows || rows.length === 0) return null;
  const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {cols.map((c) => <td key={c}>{formatCell(r[c])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function formatCell(v: any) {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return v.toLocaleString();
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

/** Trang Ask */
export default function Ask() {
  const [q, setQ] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [rows, setRows] = useState<AnyRow[] | null>(null);

  // cache stations của Line_1
  const [stations, setStations] = useState<Station[]>([]);
  useEffect(() => { (async () => setStations(await Api.lineStations("Line_1")))(); }, []);
  const stationIndex = useMemo(() => {
    const m = new Map<string, Station>();
    for (const s of stations) {
      if (s.id) m.set(norm(s.id), s);
      if (s.name) m.set(norm(s.name), s);
      if (s.label) m.set(norm(s.label), s);
      if (s.code) m.set(norm(s.code), s);
    }
    return m;
  }, [stations]);

  async function run() {
    setLoading(true); setErr(null); setRows(null); setInfo("");
    try {
      const res = await interpretAndQuery(q, stationIndex);
      setInfo(res.explain);
      const data = Array.isArray(res.data) ? res.data : [res.data];
      setRows(data);
    } catch (e: any) { setErr(e.message || String(e)); }
    finally { setLoading(false); }
  }

  return (
    <>
      <h2>Metro HCMC</h2>

      <div className="row" style={{ marginTop: 10 }}>
        <input
          className="input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") run(); }}
          placeholder='VD: "trạm của tuyến 1", "trip từ Bến Thành đến Suối Tiên ngày 2025-09-14", "vé của P001", "giá vé đang áp dụng hôm nay"'
        />
        <button className="btn btn-primary" onClick={run}>Ask</button>
      </div>

      {info && <div className="info">→ {info}</div>}
      {loading && (
        <div className="info" style={{ marginTop: 10 }}>
          <span className="spinner" /> Đang tải dữ liệu…
        </div>
      )}
      {err && <div className="error">{err}</div>}
      {rows && rows.length > 0 && <AutoTable rows={rows} />}

      <Scenarios onPick={(s) => setQ(s)} />
    </>
  );
}

/** Diễn giải câu hỏi & gọi API */
async function interpretAndQuery(
  query: string,
  stationIndex: Map<string, Station>
): Promise<{ explain: string; data: AnyRow[] | AnyRow; }> {
  const raw = query.trim();
  if (!raw) throw new Error("Bạn hãy nhập câu hỏi.");
  const S = norm(raw);

  // LINES
  if (/(danh sach|tat ca|list).*(line|tuyen)|^(lines?|tuyen)$/.test(S)) {
    return { explain: "Gọi /api/lines", data: await Api.lines() as any };
  }
  // STATIONS của tuyến
  {
    const m = S.match(/(tram|station).*(cua|thuoc)?\s*(line[_ ]?(\d+)|tuyen\s*(\d+))/);
    if (m) {
      const num = m[4] || m[5];
      const lineId = num ? `Line_${num}` : "Line_1";
      const data = await Api.lineStations(lineId) as any;
      return { explain: `Gọi /api/lines/${lineId}/stations`, data };
    }
  }
  // Số trạm tuyến X
  {
    const m = S.match(/(tuyen|line)[ _]?(\d+).*(bao nhieu|how many).*(tram|station)/);
    if (m) {
      const lineId = `Line_${m[2]}`;
      const list = await Api.lineStations(lineId) as AnyRow[];
      return { explain: `Gọi /api/lines/${lineId}/stations rồi đếm`, data: [{ lineId, numStations: list.length }] };
    }
  }
  // Trạm X thuộc tuyến nào?
  if (/(thuoc tuyen nao|thuoc line nao|\?)\s*$/.test(S) && /(tram|station)/.test(S)) {
    const name = S.split(/thuoc tuyen nao|thuoc line nao|\?/)[0].replace(/.*(tram|station)\s*/, "").trim();
    const st = stationIndex.get(norm(name));
    if (!st) throw new Error("Không nhận ra trạm bạn hỏi.");
    const lineStations = await Api.lineStations("Line_1") as Station[];
    const found = lineStations.some((x) => x.id === st.id);
    return { explain: `Tìm trong /api/lines/Line_1/stations`, data: [{ station: st.label || st.name || st.id, lineId: found ? "Line_1" : "N/A" }] };
  }
  // Mã trạm X
  {
    const m = S.match(/(ma|code).*(tram|station)\s+(.+)/);
    if (m) {
      const st = stationIndex.get(norm(m[3]));
      if (!st) throw new Error("Không nhận ra trạm.");
      return { explain: "Tra trong cache stations", data: [{ station: st.label || st.name || st.id, code: st.code ?? "" }] };
    }
  }

  // TRIPS
  if (/(trip|chuyen|hanh trinh)/.test(S)) {
    const mf = S.match(/(tu|từ)\s+([^]+?)\s+(den|to|->)/);
    const mt = S.match(/(den|to|->)\s+([^]+?)(\s|$)/);
    if (!mf || !mt) throw new Error("Thiếu điểm đi/đến. Ví dụ: trip từ Bến Thành đến Suối Tiên ngày 2025-09-14");
    const md = S.match(/(ngay|date)\s*(\d{4}-\d{2}-\d{2})/);
    const dateWord = parseVietnameseDateWord(S);
    const date = md?.[2] || dateWord || todayISO();

    const fromText = mf[2].trim();
    const toText = mt[2].trim();
    const fromSt = stationIndex.get(norm(fromText));
    const toSt = stationIndex.get(norm(toText));
    const fromId = fromSt?.id || fromText;
    const toId = toSt?.id || toText;

    const data = await Api.trips({ from: fromId, to: toId, date }) as any;
    return { explain: `Gọi /api/trips?from=${fromId}&to=${toId}&date=${date}`, data };
  }

  // TICKETS – buyer
  {
    const m = S.match(/(ve|tickets?).*(cua|buyer)\s*(p\d{3})/);
    if (m) {
      const buyer = m[3].toUpperCase();
      return { explain: `Gọi /api/tickets?buyer=${buyer}`, data: await Api.tickets({ buyer }) as any };
    }
  }
  // TICKETS – fare
  {
    const m = S.match(/(ve|tickets?).*(loai|fare)\s*(fr[_a-z0-9]+)/);
    if (m) {
      const fare = m[3].toUpperCase();
      return { explain: `Gọi /api/tickets?fare=${fare}`, data: await Api.tickets({ fare }) as any };
    }
  }
  // TICKETS – phương thức
  {
    const method = detectMethod(S);
    if (/(ve|tickets?)/.test(S) && method) {
      return { explain: `Gọi /api/tickets?method=${method}`, data: await Api.tickets({ method }) as any };
    }
  }
  // TICKETS – trong ngày
  if (/(ve|tickets?)/.test(S) && /(ngay|date|hom nay|hom qua|ngay mai)/.test(S)) {
    const md = S.match(/(ngay|date)\s*(\d{4}-\d{2}-\d{2})/);
    const d = md?.[2] || parseVietnameseDateWord(S) || todayISO();
    return { explain: `Gọi /api/tickets?date=${d}`, data: await Api.tickets({ date: d }) as any };
  }
  // TICKETS – khoảng ngày
  {
    const m = S.match(/(ve|tickets?).*(tu|from)\s*(\d{4}-\d{2}-\d{2}).*(den|to)\s*(\d{4}-\d{2}-\d{2})/);
    if (m) {
      const dateFrom = m[3], dateTo = m[5];
      return { explain: `Gọi /api/tickets?dateFrom=${dateFrom}&dateTo=${dateTo}`, data: await Api.tickets({ dateFrom, dateTo }) as any };
    }
  }

  // SUMMARY
  if (/(doanh thu|summary|tong tien|tong so ve)/.test(S)) {
    const m = S.match(/(tu|from)\s*(\d{4}-\d{2}-\d{2}).*(den|to)\s*(\d{4}-\d{2}-\d{2})/);
    const dWord = parseVietnameseDateWord(S);
    if (m) {
      const dateFrom = m[2], dateTo = m[4];
      return { explain: `Gọi /api/tickets/summary?dateFrom=${dateFrom}&dateTo=${dateTo}`, data: await Api.ticketsSummary({ dateFrom, dateTo }) as any };
    } else if (dWord) {
      return { explain: `Gọi /api/tickets/summary?dateFrom=${dWord}&dateTo=${dWord}`, data: await Api.ticketsSummary({ dateFrom: dWord, dateTo: dWord }) as any };
    }
    return { explain: "Gọi /api/tickets/summary", data: await Api.ticketsSummary({}) as any };
  }

  // FARE RULES – active
  if (/(gia ve|fare).*(dang|hien|ap dung).*(hom nay|ngay|date)/.test(S)) {
    const md = S.match(/(ngay|date)\s*(\d{4}-\d{2}-\d{2})/);
    const on = md?.[2] || parseVietnameseDateWord(S) || todayISO();
    return { explain: `Gọi /api/fare-rules/active?on=${on}`, data: await Api.fareRulesActive(on) as any };
  }
  // FARE RULES – all
  if (/(danh sach|tat ca|list).*(fare|gia ve|rule)/.test(S) || /^fare rules?$/.test(S)) {
    return { explain: "Gọi /api/fare-rules", data: await Api.fareRules() as any };
  }
  // FARE RULES – giá 1 loại
  {
    const m = S.match(/(gia|price).*(fr[_a-z0-9]+)/);
    if (m) {
      const code = m[2].toUpperCase();
      const all = await Api.fareRules() as AnyRow[];
      const one = all.find((x) => x.code?.toUpperCase?.() === code) ?? null;
      if (!one) throw new Error("Không tìm thấy loại vé.");
      return { explain: "Lọc từ /api/fare-rules", data: one };
    }
  }

  // PASSENGERS – info
  {
    const m = S.match(/(hanh khach|passenger)\s*(p\d{3})/);
    if (m) {
      const code = m[2].toUpperCase();
      return { explain: `Gọi /api/passengers?code=${code}`, data: await Api.passengers(code) as any };
    }
  }
  // PASSENGERS – tickets
  {
    const m = S.match(/(ve|tickets?).*(hanh khach|passenger)\s*(p\d{3})/);
    if (m) {
      const code = m[3].toUpperCase();
      return { explain: `Gọi /api/passengers/${code}/tickets`, data: await Api.passengerTickets(code) as any };
    }
  }

  throw new Error(
    'Chưa hiểu câu hỏi.\nThử: "danh sách lines", "trạm của tuyến 1", "tuyến 1 có bao nhiêu trạm", "mã trạm Bến Thành", "trip từ Bến Thành đến Suối Tiên ngày 2025-09-14", "vé của P001", "vé loại FR_DAY", "vé hôm nay", "vé từ 2025-09-10 đến 2025-09-14", "doanh thu", "giá vé đang áp dụng hôm nay", "hành khách P003".'
  );
}

/** Gợi ý */
function Scenarios({ onPick }: { onPick: (s: string) => void }) {
  const groups: { title: string; items: string[] }[] = [
    { title: "Lines & Stations", items: [
      "danh sách lines",
      "trạm của tuyến 1",
      "tuyến 1 có bao nhiêu trạm",
      "mã trạm Bến Thành",
      "trạm Bến Thành thuộc tuyến nào",
    ]},
    { title: "Trips", items: [
      "trip từ Bến Thành đến Suối Tiên ngày 2025-09-14",
      "trip tu Ba Son den Thu Duc hom nay",
    ]},
    { title: "Tickets", items: [
      "vé của P001",
      "vé loại FR_DAY",
      "vé e-ticket",
      "vé ngày 2025-09-14",
      "vé hôm nay",
      "vé từ 2025-09-10 đến 2025-09-14",
    ]},
    { title: "Summary doanh thu", items: [
      "doanh thu",
      "tổng tiền từ 2025-09-10 đến 2025-09-14",
      "summary hôm nay",
    ]},
    { title: "Fare rules", items: [
      "giá vé đang áp dụng hôm nay",
      "giá vé đang áp dụng ngày 2025-09-14",
      "danh sách giá vé",
      "giá FR_3DAY",
    ]},
    { title: "Passengers", items: [
      "hành khách P003",
      "vé của hành khách P005",
    ]},
  ];
  return (
    <div className="scn-group">
      <h3>Ví dụ nhanh</h3>
      {groups.map((g) => (
        <div key={g.title} style={{ marginBottom: 8 }}>
          <div className="scn-title">{g.title}</div>
          <div className="scn-actions">
            {g.items.map((s) => (
              <button key={s} className="btn btn-ghost btn-sm" onClick={() => onPick(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
