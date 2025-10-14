type Row = Record<string, any>;

function prettyHeader(k: string) {
  const map: Record<string, string> = {
    code: "Mã",
    label: "Tên",
    name: "Tên",
    order: "Thứ tự",
    line: "Tuyến",
    lineCode: "Mã tuyến",
    station: "Trạm",
    stationCode: "Mã trạm",
    start: "Đầu",
    end: "Cuối",
    revenue: "Doanh thu",
    price: "Giá",
    date: "Ngày",
    iri: "IRI",
  };
  return map[k] || k.replace(/[_\-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function inferColumns(rows: Row[]) {
  const keys = new Set<string>();
  rows.forEach((r) => Object.keys(r || {}).forEach((k) => keys.add(k)));
  const pref = ["code","label","name","order","line","lineCode","station","stationCode","start","end","price","revenue","date"];
  const rest = [...keys].filter((k) => !pref.includes(k));
  return [...pref.filter((k) => keys.has(k)), ...rest];
}

function renderCell(v: any) {
  if (v == null) return "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

export default function GlassTable({ rows }: { rows: Row[] }) {
  if (!rows || rows.length === 0) return null;

  const cols = inferColumns(rows).filter(c => c !== "iri");   
  const safeRows = rows.map(({ iri, ...rest }) => rest);     

  return (
    <div className="glass-table-wrap">
      <table className="glass-table">
        <thead>
          <tr>{cols.map((c) => <th key={c}>{prettyHeader(c)}</th>)}</tr>
        </thead>
        <tbody>
          {safeRows.map((r, i) => (
            <tr key={i}>
              {cols.map((c) => <td key={c}>{renderCell(r?.[c])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
