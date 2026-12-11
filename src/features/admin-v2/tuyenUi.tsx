import type { CSSProperties } from "react";
import type { MauTuyen, Not, TuyenChang } from "../../services/adminV2Api";
import { StatusChip } from "./cmsUi";
import { vnd } from "./giaUi";
import { changHo, mauVar, MAU_TUYEN, thuNhan } from "./tuyenLogic";

// Khối giao diện dùng chung của Tuyến & Nốt (vòng 16, DESIGN-SYSTEM.md C42..C45).
// Màu tuyến là DỮ LIỆU: gán per-instance vào --route-color bằng chính 9 token --color-route-* của Hệ Tuyến.

const styleMau = (m: string) => ({ "--route-color": mauVar(m) }) as CSSProperties;

// Chấm màu tuyến (đầu dòng danh sách, breadcrumb)
export function ChamMau({ mau }: { mau: MauTuyen | string }) {
  return <span className="cms-dot" style={styleMau(mau)} aria-hidden="true" />;
}

// C42 — danh sách Chặng có thứ tự. `hanhDong` có → hiện ↑ / ↓ / ✕ (form); không có → chỉ đọc (chi tiết).
export function DanhSachChang({ changs, mau, hanhDong, hrefChang }: {
  changs: TuyenChang[];
  mau: MauTuyen | string;
  hanhDong?: { len: (i: number) => void; xuong: (i: number) => void; go: (i: number) => void };
  hrefChang?: (id: string) => React.ReactNode;
}) {
  return (
    <ul className="cms-seg" style={styleMau(mau)}>
      {changs.map((c, i) => (
        <li key={c.id}>
          <span className="no">{i + 1}</span>
          <span className="ten">
            {hrefChang ? hrefChang(c.id) : c.ten}
            {c.trangThai === "ngung" && <span className="cms-muted"> (đã ngừng)</span>}
          </span>
          <span className="gia">{vnd(c.giaNl)} người lớn</span>
          {hanhDong && (
            <span className="cms-row-actions">
              <button type="button" className="admin-btn-ghost" disabled={i === 0} onClick={() => hanhDong.len(i)} aria-label={`Lên một bậc: ${c.ten}`}>↑</button>
              <button type="button" className="admin-btn-ghost" disabled={i === changs.length - 1} onClick={() => hanhDong.xuong(i)} aria-label={`Xuống một bậc: ${c.ten}`}>↓</button>
              <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={() => hanhDong.go(i)} aria-label={`Gỡ khỏi tuyến: ${c.ten}`}>✕</button>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

// Cảnh báo chặng hở — KHÔNG chặn, vẫn lưu được (Authority chốt)
export function CanhBaoHo({ changs }: { changs: TuyenChang[] }) {
  const ho = changHo(changs);
  if (ho.length === 0) return null;
  return (
    <p className="cms-hint cms-warn" role="status">
      Có chỗ hở: {ho.join("; ")}. Vẫn lưu được — khách tự di chuyển đoạn này.
    </p>
  );
}

// C43 — khối tổng giá theo đối tượng. `dieuChinh` là nút nhập (form) hoặc số đọc (chi tiết).
export function TongGiaBlock({ tong, dieuChinh }: {
  tong: { nl: number; te: number; eb: number };
  dieuChinh: React.ReactNode;
}) {
  return (
    <div className="cms-tong">
      <div><span className="lab">Người lớn</span><span className="val">{vnd(tong.nl)}</span></div>
      <div><span className="lab">Trẻ em</span><span className="val">{vnd(tong.te)}</span></div>
      <div><span className="lab">Em bé</span><span className="val">{vnd(tong.eb)}</span></div>
      <div><span className="lab">Điều chỉnh (±)</span>{dieuChinh}</div>
    </div>
  );
}

// C44 — chip các thứ chạy
export function ChipThu({ cacThu }: { cacThu: string[] }) {
  return <span className="cms-thu">{cacThu.map((k) => <span className="chip" key={k}>{thuNhan(k)}</span>)}</span>;
}

// C44 — bảng Nốt xuất phát. `hanhDong` có → cột Sửa/Xoá.
export function BangNot({ nots, hanhDong }: { nots: Not[]; hanhDong?: { sua: (n: Not) => void; xoa: (n: Not) => void } }) {
  return (
    <div className="cms-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Tên nốt</th><th>Giờ XP</th><th>Xe</th><th>Ngày chạy</th><th>Ghế trống</th><th>Trạng thái</th>{hanhDong && <th>Thao tác</th>}
          </tr>
        </thead>
        <tbody>
          {nots.map((n) => (
            <tr key={n.id}>
              <td>{n.ten}</td>
              <td>{n.gioXuatPhat}</td>
              <td>
                <span className="cms-ma">{n.bienKiemSoat}</span>
                {n.xeTrangThai === "bao_tri" && <span className="cms-muted"> (bảo trì)</span>}
                {n.xeTrangThai === "ngung" && <span className="cms-muted"> (đã ngừng)</span>}
              </td>
              <td><ChipThu cacThu={n.cacThu} /></td>
              <td>{n.gheTrong}</td>
              <td><StatusChip value={n.trangThai} /></td>
              {hanhDong && (
                <td>
                  <div className="cms-row-actions">
                    <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => hanhDong.sua(n)}>Sửa</button>
                    <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={() => hanhDong.xoa(n)}>Xoá</button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// C45 — bộ chọn màu tuyến: 9 nút tròn, KHÔNG có ô chọn màu tự do
export function ChonMau({ value, onChange }: { value: MauTuyen; onChange: (m: MauTuyen) => void }) {
  return (
    <div className="cms-mau" role="group" aria-label="Màu tuyến">
      {MAU_TUYEN.map((m) => (
        <button
          key={m.v}
          type="button"
          aria-pressed={value === m.v}
          aria-label={m.nhan}
          title={m.nhan}
          style={styleMau(m.v)}
          onClick={() => onChange(m.v)}
        />
      ))}
    </div>
  );
}
