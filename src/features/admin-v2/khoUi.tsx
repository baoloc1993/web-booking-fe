import { Link } from "react-router-dom";
import { type TourDungLuuTru } from "../../services/adminV2Api";
import { StatusChip } from "./cmsUi";
import { ngayDem } from "./tourLogic";

// Khối giao diện dùng chung của Khách sạn · Nhà hàng · Khuyến mại (vòng 18, DESIGN-SYSTEM.md C50/C51).

// C50 — dãy sao hạng khách sạn: ★ đặc `--color-text`, ☆ rỗng `--color-text-muted`; đọc được cả khi dán ra chữ, không chỉ dựa vào màu.
export function Sao({ n }: { n: number }) {
  const sao = Math.max(0, Math.min(5, n));
  return (
    <span className="cms-star" role="img" aria-label={`${sao} sao`}>
      {"★".repeat(sao)}<span className="off">{"☆".repeat(5 - sao)}</span>
    </span>
  );
}

// C51 — danh sách dòng con có giá (dạng đọc): loại phòng / món / add-on lưu trú
export function DongCoGia({ rows, rong }: { rows: { key: string; ten: React.ReactNode; phu?: string; gia: string }[]; rong: string }) {
  if (rows.length === 0) return <p className="cms-muted cms-used-empty">{rong}</p>;
  return (
    <ul className="cms-lines">
      {rows.map((r) => (
        <li key={r.key}>
          <span className="ten">{r.ten}</span>
          {r.phu && <span className="phu">{r.phu}</span>}
          <span className="gia">{r.gia}</span>
        </li>
      ))}
    </ul>
  );
}

// "Tour đang dùng (add-on)" — dữ liệu thật từ bảng nối; chưa có thì ghi một câu
export function TourDungList({ tours, loai }: { tours: TourDungLuuTru[]; loai: string }) {
  if (tours.length === 0) return <p className="cms-muted cms-used-empty">Chưa có tour nào dùng {loai} này</p>;
  return (
    <ul className="cms-used-list">
      {tours.map((t) => (
        <li key={t.tourId}>
          <span className="cms-used-kind">Tour</span>
          <Link className="cms-linkish" to={`/admin-v2/tour/${t.tourId}`}>{t.ten}</Link>
          <span className="cms-muted">{[t.soNgay == null ? null : ngayDem(t.soNgay, t.soDem), `${loai === "khách sạn" ? "Loại phòng" : "Món"}: ${t.dong}`].filter(Boolean).join(" · ")}</span>
          <StatusChip value={t.trangThai} />
        </li>
      ))}
    </ul>
  );
}
