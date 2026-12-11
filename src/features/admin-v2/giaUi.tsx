import { Link } from "react-router-dom";
import type { MuaApDung } from "../../services/adminV2Api";
import { StatusChip } from "./cmsUi";

// Khối dùng chung của Bảng giá + Chặng (vòng 15, DESIGN-SYSTEM.md C40/C41). Chỉ lắp từ token Hệ Tuyến.

export const MUA: { value: MuaApDung; nhan: string }[] = [
  { value: "ca_nam", nhan: "Cả năm" },
  { value: "cao_diem", nhan: "Cao điểm" },
  { value: "thap_diem", nhan: "Thấp điểm" },
];
export const muaNhan = (v: string) => MUA.find((m) => m.value === v)?.nhan ?? v;

// 4800000 → "4.800.000 ₫" (dấu chấm nghìn kiểu Việt, cố định — không phụ thuộc locale trình duyệt)
export function vnd(n: number): string {
  return `${String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} ₫`;
}

// "2026-12-31" → "31/12/2026"
export function ngayVN(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

// Quá hạn = Đến ngày đã qua (so theo ngày local, chuỗi ISO so được trực tiếp). Chỉ để thông tin — không chặn gì.
export function hetHan(denNgay: string): boolean {
  const h = new Date();
  const homNay = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
  return denNgay < homNay;
}

export function HetHanChip({ denNgay }: { denNgay: string }) {
  return hetHan(denNgay) ? <span className="cms-badge warn" title={`Hết hạn ${ngayVN(denNgay)}`}>Hết hạn</span> : null;
}

// C40 — khối 3 mức giá. compact = một dòng dùng trong danh sách.
export function PriceBlock({ giaNl, giaTe, giaEb, compact }: { giaNl: number; giaTe: number; giaEb: number; compact?: boolean }) {
  if (compact) {
    return <span className="cms-price-compact">{vnd(giaNl)} · {vnd(giaTe)} · {vnd(giaEb)}</span>;
  }
  return (
    <div className="cms-price-grid">
      {[["Người lớn", giaNl], ["Trẻ em", giaTe], ["Em bé", giaEb]].map(([nhan, v]) => (
        <div className="cms-price-cell" key={nhan as string}>
          <span className="cms-price-label">{nhan}</span>
          <span className="cms-price-value">{vnd(v as number)}</span>
        </div>
      ))}
    </div>
  );
}

// C41 — danh sách bản ghi đang dùng, mỗi dòng bấm sang chi tiết.
export function UsedList({ nhan, items, trong, hrefCua }: {
  nhan: string; items: { id: string; ten: string; trangThai: string }[]; trong: string; hrefCua: (id: string) => string;
}) {
  if (items.length === 0) return <p className="cms-muted cms-used-empty">{trong}</p>;
  return (
    <ul className="cms-used-list">
      {items.map((i) => (
        <li key={i.id}>
          <span className="cms-used-kind">{nhan}</span>
          <Link className="cms-linkish" to={hrefCua(i.id)}>{i.ten}</Link>
          <StatusChip value={i.trangThai} />
        </li>
      ))}
    </ul>
  );
}
