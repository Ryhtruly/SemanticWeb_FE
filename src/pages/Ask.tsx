import { useAsk } from "../hooks/useAsk";
import { useMemo, useState } from "react";
import GlassTable from "../component/glassTable";

type Row = Record<string, any>;

function summarize(rows: Row[] | null, info?: string) {
  if (!rows || rows.length === 0) return info || "";
  if (rows.length === 1) {
    const r = rows[0] || {};
    const name = (r as any).label || (r as any).name || (r as any).station || (r as any).code || "";
    if ("stationCount" in r) return `Số trạm của tuyến ${(r as any).line || (r as any).lineCode || ""}: ${(r as any).stationCount}`;
    if ("revenue" in r) return `Doanh thu: ${(r as any).revenue}`;
    if ((r as any).start && (r as any).end) return `Đầu - cuối: ${(r as any).start} → ${(r as any).end}`;
    if (name && (r as any).code && name !== (r as any).code) return `${name} (${(r as any).code})`;
    if (name) return `${name}`;
    return info || "1 kết quả";
  }
  return `${rows.length} kết quả — xem bảng bên dưới`;
}

export default function Ask() {
  const { q, setQ, loading, submit, info, err, rows } = useAsk();
  const [open, setOpen] = useState(true);
  const oneLine = useMemo(() => summarize(rows, info), [rows, info]);

  return (
    <>
      {/* Ô nhập + nút search (trên) */}
      <div className="ask-row">
        <input
          className="ask-input"
          placeholder="Hỏi gì cũng được… (vd: 'danh sách vé', 'tuyến 1 có bao nhiêu trạm')"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        <button className="ask-btn" onClick={submit} disabled={loading} aria-label="Tìm" />
      </div>

      {/* Một dòng kết quả + nút chữ Ẩn/Xem bảng */}
      <div className="subtle" style={{ marginTop: 10 }}>
        {err ? <span style={{ color: "#c9364f" }}>⚠ {err}</span> : oneLine ? <>→ {oneLine}</> : null}
        {!err && rows && rows.length > 0 && (
          <button className="link-btn" onClick={() => setOpen(v => !v)}>
            {open ? "Ẩn bảng" : "Xem bảng"}
          </button>
        )}
      </div>

      {/* Bảng kết quả */}
      {open && rows && rows.length > 0 && <GlassTable rows={rows} />}
    </>
  );
}
