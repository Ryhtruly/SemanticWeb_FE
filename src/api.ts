
const API_BASE: string =
  (import.meta as any).env?.VITE_API_BASE ?? "http://localhost:5179/api";

async function fetchJSON<T = any>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    ...init,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText}: ${text}`);
  }
  try {
    return text ? (JSON.parse(text) as T) : (undefined as any);
  } catch {
    return text as unknown as T;
  }
}

function qs(params: Record<string, any | undefined>): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    u.set(k, String(v));
  }
  const s = u.toString();
  return s ? `?${s}` : "";
}

export const Api = {
  base: API_BASE,

  // ---------- Lines ----------
  lines(): Promise<any> {
    return fetchJSON(`${API_BASE}/lines`);
  },

  lineStations(lineId: string): Promise<any> {
    return fetchJSON(
      `${API_BASE}/lines/${encodeURIComponent(lineId)}/stations`
    );
  },

  // ---------- Trips ----------
  trips(params: { from: string; to: string; date?: string }): Promise<any> {
    const query = qs({
      from: params.from,
      to: params.to,
      date: params.date,
    });
    return fetchJSON(`${API_BASE}/trips${query}`);
  },

  // ---------- Tickets (list + filters) ----------
  tickets(params: {
    buyer?: string;    // P001 ...
    fare?: string;     // FR_DAY ...
    method?: string;   // "cash" | "bank card" | "e-ticket"
    date?: string;     // YYYY-MM-DD (lọc trong 1 ngày)
    dateFrom?: string; // YYYY-MM-DD
    dateTo?: string;   // YYYY-MM-DD
  } = {}): Promise<any> {
    const query = qs(params);
    return fetchJSON(`${API_BASE}/tickets${query}`);
  },

  // ---------- Tickets summary ----------
  ticketsSummary(params: {
    dateFrom?: string; // YYYY-MM-DD
    dateTo?: string;   // YYYY-MM-DD
  } = {}): Promise<any> {
    const query = qs(params);
    return fetchJSON(`${API_BASE}/tickets/summary${query}`);
  },

  // ---------- Fare rules ----------
  fareRules(): Promise<any> {
    return fetchJSON(`${API_BASE}/fare-rules`);
  },

  fareRulesActive(on?: string): Promise<any> {
    const query = qs(on ? { on } : {});
    return fetchJSON(`${API_BASE}/fare-rules/active${query}`);
  },

  // ---------- Passengers ----------
  passengers(code?: string): Promise<any> {
    const query = qs(code ? { code } : {});
    return fetchJSON(`${API_BASE}/passengers${query}`);
  },

  passengerTickets(code: string): Promise<any> {
    return fetchJSON(
      `${API_BASE}/passengers/${encodeURIComponent(code)}/tickets`
    );
  },
};
