import { useAsk } from "../hooks/useAsk";
import { useState } from "react";
import GlassTable from "../component/glassTable";

export default function Ask() {
  // ✅ Thay 'info' bằng 'answer'
  const { q, setQ, loading, submit, answer, err, rows } = useAsk();
  const [open, setOpen] = useState(true);

  return (
    <>
      {/* Ô nhập + nút search */}
      <div className="ask-row">
        <input
          className="ask-input"
          placeholder="Hỏi gì cũng được… (vd: 'tìm chuyến đi Bến Thành', 'doanh thu vé')"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        <button 
          className="ask-btn" 
          onClick={submit} 
          disabled={loading} 
          aria-label="Tìm" 
        />
      </div>

      {/* Dòng hiển thị kết quả tự nhiên */}
      <div className="subtle" style={{ marginTop: 10 }}>
        {/* Nếu có lỗi thì hiện lỗi, nếu không thì hiện câu trả lời (answer) */}
        {err ? (
          <span style={{ color: "#c9364f" }}>⚠ {err}</span>
        ) : (
          answer && <>→ {answer}</>
        )}

        {/* Nút ẩn/hiện bảng */}
        {!err && rows && rows.length > 0 && (
          <button className="link-btn" onClick={() => setOpen(v => !v)}>
            {open ? "Ẩn bảng" : "Xem bảng"}
          </button>
        )}
      </div>

      {/* Bảng dữ liệu */}
      {open && rows && rows.length > 0 && <GlassTable rows={rows} />}
    </>
  );
}