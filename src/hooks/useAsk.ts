import { useEffect, useMemo, useState } from "react";
import { 
  linesApi, stationsApi, tripsApi, ticketsApi, fareRulesApi, passengersApi 
} from "../api";
import { norm, buildStationIndex, findStation } from "../utils/text";
import { matchIntent } from "../nlp/matcher";
import { generateNaturalResponse } from "../nlp/responder";

type AnyRow = Record<string, any>;

export function useAsk() {
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [rows, setRows] = useState<AnyRow[] | null>(null);

  const [stationsCache, setStationsCache] = useState<any[]>([]);
  useEffect(() => {
    (async () => {
      try {
        const lines = (await linesApi.list()) as any[];
        const all: any[] = [];
        for (const ln of lines) {
          const lc = ln.code || ln.lineCode || ln.id;
          if (!lc) continue;
          const sts = (await linesApi.stations(lc)) as any[];
          all.push(...sts.map((s) => ({ ...s, lineCode: lc })));
        }
        setStationsCache(all);
      } catch {}
    })();
  }, []);
  const stationIndex = useMemo(() => buildStationIndex(stationsCache), [stationsCache]);

  async function submit() {
    if (!q.trim()) return;
    setLoading(true);
    setErr(null);
    setRows(null);
    setAnswer("Đang suy nghĩ...");

    try {
      const { intent, params } = matchIntent(q);
      console.log("Matched Intent:", intent, params);

      let data: any = null;

      switch (intent) {
        case 'LIST_STATIONS': data = await stationsApi.list(); break;
        case 'STATION_BY_CODE': data = await stationsApi.byCode(params.code); break;
        case 'SEARCH_STATION': data = await stationsApi.search(params.query); break;
        
        case 'STATION_WHICH_LINE': {
           const st = findStation(params.rawStation, stationIndex);
           if (!st) throw new Error(`Không tìm thấy trạm "${params.rawStation}"`);
           const lines = new Set<string>();
           for (const s of stationIndex.values()) {
             // ✅ Đã sửa lỗi Type: thêm || "" vào các biến có thể undefined
             if (norm(s.code || "") === norm(st.code || "") || norm(s.label || "") === norm(st.label || "")) {
               if (s.lineCode) lines.add(s.lineCode);
             }
           }
           data = [{ station: st.label, lines: [...lines] }];
           break;
        }

        case 'LIST_LINES': data = await linesApi.list(); break;
        case 'LINE_DETAIL': data = await linesApi.byCode(params.code); break;
        case 'LINE_TERMINI': data = await linesApi.termini(params.code); break;
        case 'LINE_STATIONS': data = await linesApi.stations(params.code); break;
        case 'LINE_STATION_COUNT': {
           const list = (await linesApi.stations(params.code)) as any[];
           data = { line: params.code, stationCount: list.length };
           break;
        }

        case 'LIST_TRIPS': data = await tripsApi.list(); break;
        case 'TRIP_BY_LINE': data = await tripsApi.byLine(params.code); break;
        case 'TRIP_START_END': data = await tripsApi.startEnd(params.code); break;
        case 'TRIP_BY_TIME': data = await tripsApi.byTime(params.fromISO, params.toISO); break;
        case 'TRIP_SEARCH': data = await tripsApi.search(params.fromStation, params.toStation, params.date); break;

        case 'LIST_TICKETS': data = await ticketsApi.list(); break;
        case 'TICKET_BY_CODE': data = await ticketsApi.byCode(params.code); break;
        case 'TICKET_BY_PASSENGER': data = await ticketsApi.byPassenger(params.code); break;
        case 'TICKET_BY_FARE': data = await ticketsApi.byFare(params.code); break;
        case 'TICKET_REVENUE': data = await ticketsApi.summary(params.from, params.to); break;
        case 'TICKET_BY_DATE': data = await ticketsApi.summary(params.date, params.date); break;
        case 'TICKET_E_TICKET': {
           const list = (await ticketsApi.list()) as any[];
           data = list.filter(x => JSON.stringify(x).toLowerCase().includes('e-ticket'));
           break;
        }

        case 'LIST_PASSENGERS': data = await passengersApi.list(); break;
        case 'PASSENGER_BY_CODE': data = await passengersApi.byCode(params.code); break;
        case 'PASSENGER_TICKETS': data = await passengersApi.tickets(params.code); break;
        // ✅ Đã có hàm topSpenders nên không còn lỗi đỏ
        case 'PASSENGER_TOP_SPENDERS': data = await passengersApi.topSpenders(params.limit); break;

        case 'LIST_FARE_RULES': data = await fareRulesApi.list(); break;
        case 'FARE_RULE_BY_CODE': data = await fareRulesApi.byCode(params.code); break;
        case 'FARE_RULE_ACTIVE': data = await fareRulesApi.activeOn(params.date); break;

        default:
          throw new Error("Xin lỗi, tôi chưa hiểu câu hỏi này.");
      }

      const finalRows = Array.isArray(data) ? data : [data];
      setRows(finalRows);
      setAnswer(generateNaturalResponse(intent, data, params));

    } catch (e: any) {
      setErr(e.message || "Lỗi không xác định");
      setAnswer("");
    } finally {
      setLoading(false);
    }
  }

  return { q, setQ, answer, loading, err, rows, submit };
}