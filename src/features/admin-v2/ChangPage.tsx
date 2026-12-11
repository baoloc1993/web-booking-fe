import { useState } from "react";
import { Link } from "react-router-dom";
import { changApi, tuyenApi, type Chang } from "../../services/adminV2Api";
import {
  CrumbList, EmptyBox, PageHead, Skeleton, StatusChip, useCmsList, useGhi, LoiDong, PhanTrang, useChipKetQua, useDoiTrangThai, useTrang } from "./cmsUi";
import ChangForm from "./ChangForm";
import { HetHanChip, vnd } from "./giaUi";
import "./cms22-tuyen-tour.css";

// S18 — Danh sách Chặng (vòng 15, AC-62; vòng 22 AC-96/AC-98: khớp thiết kế — 1 ô tìm, không lọc Dịch vụ, không nút Xoá trên dòng;
// Xoá nằm ở đầu trang chi tiết).
export default function ChangPage() {
  const { state, reload } = useCmsList(changApi.list);
  const ghi = useGhi();
  const { chip, bao } = useChipKetQua();
  const dt = useDoiTrangThai(reload, bao);
  const [q, setQ] = useState("");
  const [form, setForm] = useState<{ sua: Chang | null } | null>(null);

  const items = state.kind === "ready" ? state.items : [];
  const loc = items.filter((c) => !q.trim() || c.ten.toLowerCase().includes(q.trim().toLowerCase()));
  const dangLoc = !!q.trim();
  const boLoc = () => setQ("");
  const pg = useTrang(loc, q);
  const themMoi = () => setForm({ sua: null });

  async function doiTT(c: Chang) {
    // Chuyển sang Ngừng khi còn Tuyến ĐANG HOẠT ĐỘNG dùng: cảnh báo, vẫn cho (AC-68b) — chặng ở lại trong tuyến, gắn "(đã ngừng)"
    if (c.trangThai === "hoat_dong") {
      const t = await ghi(() => tuyenApi.list());
      const dung = t.ok ? t.value.filter((x) => x.trangThai === "hoat_dong" && x.changs.some((k) => k.id === c.id)) : [];
      if (dung.length > 0 && !window.confirm(`Chặng này đang nằm trong ${dung.length} tuyến đang hoạt động (${dung.map((x) => x.ten).join(", ")}). Vẫn ngừng? Chặng ở lại trong tuyến và được đánh dấu "(đã ngừng)".`)) return;
    }
    await dt.doi(c.id, () => changApi.setStatus(c.id, c.trangThai === "hoat_dong" ? "ngung" : "hoat_dong", c.version));
  }

  return (
    <>
      <CrumbList nhom="Danh mục" muc="Chặng" />
      <PageHead
        chip={chip}
        title="Danh sách Chặng"
        sub="Click tên để xem chi tiết"
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm mới chặng</button>}
      />

      {state.kind === "ready" && items.length > 0 && (
        <div className="cms-filters">
          <input type="search" placeholder="Tìm tên chặng…" aria-label="Tìm theo tên chặng" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}

      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && items.length === 0 && (
        <EmptyBox text="Chưa có chặng nào — chặng là đoạn đường từ điểm A đến điểm B kèm bảng giá; Tuyến xâu nhiều chặng lại với nhau." actionLabel="+ Thêm mới chặng" onAction={themMoi} />
      )}
      {state.kind === "ready" && items.length > 0 && dangLoc && loc.length === 0 && (
        <EmptyBox text="Không có chặng nào khớp" actionLabel="Bỏ lọc" onAction={boLoc} />
      )}
      {state.kind === "ready" && loc.length > 0 && (
        <>
        <div className="cms-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th className="cms-col-ten">Tên chặng</th><th className="cms-hide-sm">Dịch vụ</th><th className="cms-hide-sm">Loại xe</th><th>Bảng giá / Giá NL</th><th>TT</th><th className="cms-col-tt"><span className="cms-sr">Thao tác</span></th></tr>
            </thead>
            <tbody>
              {pg.items.map((c) => (
                <tr key={c.id}>
                  <td className="cms-col-ten"><Link className="cms-linkish" to={`/admin-v2/chang/${c.id}`}>{c.ten}</Link></td>
                  <td className="cms-hide-sm">{c.dichVuTen}</td>
                  <td className="cms-hide-sm">{c.loaiXeTen}</td>
                  <td>
                    <span className="cms-sub-dong cms-gia-ten">{c.bangGiaTen}{c.bangGiaTrangThai === "ngung" && " (đã ngừng)"}</span>
                    <span className="cms-mono cms-gia-nl">{vnd(c.giaNl)}</span> <HetHanChip denNgay={c.denNgay} />
                  </td>
                  <td><StatusChip value={c.trangThai} /></td>
                  <td className="cms-col-tt">
                    <div className="cms-row-actions">
                      <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setForm({ sua: c })}>Sửa</button>
                      <button type="button" className="admin-btn-ghost" onClick={() => doiTT(c)}>Đổi TT</button>
                      <LoiDong loi={dt.loi} id={c.id} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PhanTrang pg={pg} />
      </>
      )}

      {form && <ChangForm sua={form.sua} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); bao("luu"); }} />}
    </>
  );
}
