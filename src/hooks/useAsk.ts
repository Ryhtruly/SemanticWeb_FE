// src/hooks/useAsk.ts
import { useEffect, useMemo, useState } from "react";
import {
  linesApi,
  stationsApi,
  tripsApi,
  ticketsApi,
  fareRulesApi,
  passengersApi,
} from "../api";
import {
  norm,
  todayISO,
  parseVietnameseDateWord,
  extractLineCode,
  extractTripCode,
  buildStationIndex,
  findStation,
} from "../utils/text";

type AnyRow = Record<string, any>;

export function useAsk() {
  const [q, setQ] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [rows, setRows] = useState<AnyRow[] | null>(null);

  // Cache stations theo line (phục vụ "trạm thuộc tuyến nào")
  const [stations, setStations] = useState<any[]>([]);
  useEffect(() => {
    (async () => {
      try {
        const lines = (await linesApi.list()) as any[];
        const all: any[] = [];
        for (const ln of lines) {
          const lc = (ln as any).code || (ln as any).lineCode || (ln as any).id;
          if (!lc) continue;
          const sts = (await linesApi.stations(lc)) as any[];
          all.push(...sts.map((s) => ({ ...s, lineCode: lc })));
        }
        setStations(all);
      } catch {
        // ignore cache errors
      }
    })();
  }, []);
  const stationIndex = useMemo(() => buildStationIndex(stations as any), [stations]);

  async function submit() {
    setLoading(true);
    setErr(null);
    setRows(null);
    setInfo("");
    try {
      const res = await interpretAndQuery(q, stationIndex);
      setInfo(res.explain);
      const data = Array.isArray(res.data) ? res.data : [res.data];
      setRows(data);
    } catch (e: any) {
      setErr(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  }

  return { q, setQ, info, loading, err, rows, submit };
}

// ================== helpers/logic giữ nguyên từ file gốc ==================

function afterPrefixNormalized(S: string, rx: RegExp) {
  const m = S.match(rx);
  if (!m) return "";
  const i = S.search(rx);
  return S.slice(i + m[0].length).trim();
}

/** NL → API với chuỗi đã chuẩn hóa không dấu/lowercase */
async function interpretAndQuery(
  raw: string,
  stationIndex: Map<string, any>
): Promise<{ explain: string; data: AnyRow[] | AnyRow }> {
  const S = norm(raw || "");
  if (!S) throw new Error("Bạn hãy nhập câu hỏi.");

  // ======== ƯU TIÊN CASE CỤ THỂ TRƯỚC ========

  // (A) STATION BY CODE — “trạm mã L1-01 / station code L1-01”
  {
    const m = S.match(/(tram|station).*(ma|code)\s*([a-z0-9-]+)/i);
    if (m?.[3]) {
      const scode = m[3].toUpperCase();
      return {
        explain: `Gọi /stations/code/${scode}`,
        data: (await stationsApi.byCode(scode)) as any,
      };
    }
  }

  // (B) “mã trạm <tên>” → search name, lấy code
  if (/(ma|mã).*(tram|station)/.test(S)) {
    const kw = afterPrefixNormalized(S, /(ma|mã)\s*(tram|station)\s*/);
    if (!kw) throw new Error("Bạn hãy ghi tên trạm. Ví dụ: mã trạm Bến Thành");
    const list = (await stationsApi.search(kw)) as any[];
    const mapped = list.map((s) => ({
      label: (s as any).label || (s as any).name || (s as any).code,
      code: (s as any).code,
      iri: (s as any).iri,
    }));
    return { explain: `Gọi /stations/search?q=${kw}`, data: mapped as any };
  }

  // ======== LINES ========
  if (/(danh sach|tat ca|list).*(line|tuyen)|^(lines?|tuyen)$/.test(S)) {
    return { explain: "Gọi /lines", data: (await linesApi.list()) as any };
  }

  {
    const lc = extractLineCode(S);
    if (lc && /(thong tin|info|chi tiet)/.test(S)) {
      return { explain: `Gọi /lines/${lc}`, data: (await linesApi.byCode(lc)) as any };
    }
  }

  {
    const lc = extractLineCode(S);
    if (lc && /(dau.*cuoi|start.*end|termini)/.test(S)) {
      return {
        explain: `Gọi /lines/${lc}/start-end`,
        data: (await linesApi.termini(lc)) as any,
      };
    }
  }

  {
    const lc = extractLineCode(S);
    if (lc && /(bao nhieu|how many).*(tram|station)/.test(S)) {
      const list = (await linesApi.stations(lc)) as AnyRow[];
      return {
        explain: `Gọi /lines/${lc}/stations rồi đếm`,
        data: { line: lc, stationCount: Array.isArray(list) ? list.length : 0 },
      };
    }
  }

  {
    const lc = extractLineCode(S);
    if (lc && /(tram|station).*(cua|thuoc).*(tuyen|line)/.test(S)) {
      return {
        explain: `Gọi /lines/${lc}/stations`,
        data: (await linesApi.stations(lc)) as any,
      };
    }
  }

  // ======== STATIONS ========
  if (/(danh sach|list).*(tram|station)/.test(S)) {
    return { explain: "Gọi /stations", data: (await stationsApi.list()) as any };
  }

  if (/^(tim|tim kiem|search).*(tram|station)/.test(S)) {
    const kw = afterPrefixNormalized(S, /^(tim|tim kiem|search)\s*(tram|station)?\s*/);
    return { explain: `Gọi /stations/search?q=${kw}`, data: (await stationsApi.search(kw)) as any };
  }

  if (/(tram|station).*(thuoc).*(tuyen|line).*?(nao|\?)/.test(S)) {
    const name = S.replace(/.*(tram|station)/, "").replace(/(thuoc).*/,"").trim();
    const st = findStation(name, stationIndex);
    if (!st) throw new Error("Không nhận ra trạm bạn hỏi.");
    const lines = new Set<string>();
    for (const s of stationIndex.values()) {
      if (norm((s as any).code || "") === norm((st as any).code || "") ||
          norm((s as any).label || "") === norm((st as any).label || "")) {
        if ((s as any).lineCode) lines.add((s as any).lineCode);
      }
    }
    return { explain: "Dò trong cache stations", data: [{ station: (st as any).label || (st as any).code, lines: [...lines] }] };
  }

  // ======== TRIPS ========
  if (/(^| )(trip|chuyen|hanh trinh)( |$)/.test(S)) {
    const m = S.match(/(?:^| )(?:trip|chuyen|hanh trinh)\s+(?:tu)\s+(.+?)\s+(?:den|to|->)\s+(.+?)(?:\s+(?:ngay|date)\s+(\d{4}-\d{2}-\d{2}))?$/);
    if (!m) throw new Error('Thiếu điểm đi/đến. Ví dụ: trip từ Bến Thành đến Suối Tiên ngày 2025-09-14');
    const fromName = m[1].trim();
    const toName = m[2].trim();
    const date = m[3] || parseVietnameseDateWord(S) || todayISO();

    if (typeof (tripsApi as any).search === "function") {
      return {
        explain: `Gọi /trips/search?fromStation=${fromName}&toStation=${toName}&date=${date}`,
        data: await (tripsApi as any).search(fromName, toName, date),
      };
    }
    const fromISO = `${date}T00:00:00`;
    const toISO = `${date}T23:59:59`;
    return {
      explain: `Gọi /trips/by-time?from=${fromISO}&to=${toISO} (fallback vì chưa có /trips/search)`,
      data: (await tripsApi.byTime(fromISO, toISO)) as any,
    };
  }

  {
    const tcode = extractTripCode(raw || "");
    if (tcode && /(dau.*cuoi|start.*end)/.test(S)) {
      return { explain: `Gọi /trips/${tcode}/start-end`, data: (await tripsApi.startEnd(tcode)) as any };
    }
  }

  // ======== TICKETS ========
  if (/(doanh thu|summary|sales).*(\d{4}-\d{2}-\d{2}).*(den|to)\s*(\d{4}-\d{2}-\d{2})/.test(S)) {
    const m = S.match(/(\d{4}-\d{2}-\d{2}).*(\d{4}-\d{2}-\d{2})/)!;
    return {
      explain: `Gọi /tickets/sales?from=${m[1]}&to=${m[2]}`,
      data: (await ticketsApi.summary(m[1], m[2])) as any,
    };
  }

  if (/(^| )(ve|tickets?)( |$)/.test(S)) {
    if (/(cua|buyer).*(p\d{3})/i.test(S)) {
      const buyer = S.match(/(p\d{3})/i)![1].toUpperCase();
      return { explain: `Gọi /tickets/by-passenger/${buyer}`, data: (await ticketsApi.byPassenger(buyer)) as any };
    }
    if (/(loai|fare)\s*(fr[_a-z0-9]+)/i.test(S)) {
      const fare = S.match(/(fr[_a-z0-9]+)/i)![1].toUpperCase();
      return { explain: `Gọi /tickets/by-fare/${fare}`, data: (await ticketsApi.byFare(fare)) as any };
    }
    if (/ma|code/.test(S) && /[a-z]{2,5}-\d{4,}/i.test(S)) {
      const tcode = S.match(/[a-z]{2,5}-\d{4,}/i)![0].toUpperCase();
      return { explain: `Gọi /tickets/code/${tcode}`, data: (await ticketsApi.byCode(tcode)) as any };
    }
    if (/ve( |$).*(hom nay|today|ngay|date)/.test(S)) {
      const on = parseVietnameseDateWord(S) || S.match(/(\d{4}-\d{2}-\d{2})/)?.[1] || todayISO();
      if (typeof (ticketsApi as any).byDate === "function") {
        return { explain: `Gọi /tickets/by-date?on=${on}`, data: await (ticketsApi as any).byDate(on) };
      }
      return { explain: `Gọi /tickets/sales?from=${on}&to=${on} (fallback)`, data: (await ticketsApi.summary(on, on)) as any };
    }
    if (/e[- ]?ticket/.test(S)) {
      const list = (await ticketsApi.list()) as AnyRow[];
      const filtered = list.filter((x) => JSON.stringify(x).toLowerCase().includes("e-ticket"));
      return { explain: "Gọi /tickets rồi lọc client-side chứa 'e-ticket'", data: filtered as any };
    }
    if (/(danh sach|tat ca|list)/.test(S)) {
      return { explain: "Gọi /tickets", data: (await ticketsApi.list()) as any };
    }
  }

  // ======== FARE RULES ========
  if (/(gia ve|fare).*(dang|hien|ap dung).*(hom nay|ngay|date)/.test(S)) {
    const on = parseVietnameseDateWord(S) || S.match(/(\d{4}-\d{2}-\d{2})/)?.[1] || todayISO();
    return { explain: `Gọi /fare-rules/active?on=${on}`, data: (await fareRulesApi.activeOn(on)) as any };
  }
  if (/(danh sach|tat ca|list).*(fare|gia ve|rule)|^fare rules?$/.test(S)) {
    return { explain: "Gọi /fare-rules", data: (await fareRulesApi.list()) as any };
  }
  if (/(gia|price).*(fr[_a-z0-9]+)/i.test(S)) {
    const code = S.match(/(fr[_a-z0-9]+)/i)![1].toUpperCase();
    return { explain: `Gọi /fare-rules/code/${code}`, data: (await fareRulesApi.byCode(code)) as any };
  }

  // ======== PASSENGERS ========
  if (/(danh sach|list).*(hanh khach|khach|passenger)/.test(S)) {
    return { explain: "Gọi /passengers", data: (await passengersApi.list()) as any };
  }
  if (/(hanh khach|passenger)\s*(p\d{3})/i.test(S)) {
    const code = S.match(/(p\d{3})/i)![1].toUpperCase();
    return { explain: `Gọi /passengers/code/${code}`, data: (await passengersApi.byCode(code)) as any };
  }
  if (/(ve|tickets?).*(hanh khach|passenger)\s*(p\d{3})/i.test(S)) {
    const code = S.match(/(p\d{3})/i)![1].toUpperCase();
    return { explain: `Gọi /passengers/${code}/tickets`, data: (await passengersApi.tickets(code)) as any };
  }

  // ===== fallback =====
  throw new Error(
    'Chưa hiểu câu hỏi.\nThử: "đầu cuối tuyến 1", "termini tuyến 1", "trạm mã L1-01", "mã trạm Bến Thành", "danh sách trạm", "tìm trạm thành", "trip từ Bến Thành đến Suối Tiên ngày 2025-09-14", "doanh thu vé từ 2025-09-10 đến 2025-09-14", "danh sách khách", "vé hôm nay", "giá vé đang áp dụng hôm nay".'
  );
}
