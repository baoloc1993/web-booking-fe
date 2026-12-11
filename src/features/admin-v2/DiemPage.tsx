import { useState } from "react";
import { Link } from "react-router-dom";
import { diemApi, type Diem } from "../../services/adminV2Api";
import {
  CrumbList, EmptyBox, LoiDong, PageHead, Skeleton, StatusChip, TypeChip, useCmsList, PhanTrang, useChipKetQua, useDoiTrangThai, useTrang } from "./cmsUi";
import DiemForm, { LOAI_DIEM, khoangGia } from "./DiemForm";
import { NHAN_CHIP_LOAI_DIEM, SAC_LOAI_DIEM } from "./diemUi";

// S14 — Kho Điểm (vòng 14, AC-58; khuôn vòng 22, AC-96/97/98). Lọc theo loại + thành phố + tìm theo tên; lọc chạy ở client
// vì kho điểm của một công ty tour nhỏ (vài trăm bản ghi) — backend vẫn trả đủ. Xoá nằm ở trang chi tiết.
export default function DiemPage() {
  const { state, reload } = useCmsList(diemApi.list);
  const { chip, bao } = useChipKetQua();
  const dt = useDoiTrangThai(reload, bao);
  const [q, setQ] = useState("");
  const [loai, setLoai] = useState("");
  const [tp, setTp] = useState("");
  const [form, setForm] = useState<{ sua: Diem | null } | null>(null);

  const items = state.kind === "ready" ? state.items : [];
  const dsThanhPho = Array.from(new Set(items.map((d) => d.thanhPho))).sort((a, b) => a.localeCompare(b, "vi"));
  const loc = items.filter((d) =>
    (!loai || d.loaiDiem === loai) && (!tp || d.thanhPho === tp) &&
    (!q.trim() || d.ten.toLowerCase().includes(q.trim().toLowerCase())));
  const dangLoc = !!(q.trim() || loai || tp);
  const pg = useTrang(loc, `${q}|${loai}|${tp}`);
  const boLoc = () => { setQ(""); setLoai(""); setTp(""); };
  const themMoi = () => setForm({ sua: null });

  return (
    <>
      <CrumbList nhom="Danh mục" muc="Điểm" />
      <PageHead
        chip={chip}
        title="Danh sách Điểm"
        sub={state.kind === "ready" ? `${items.length} điểm · Click tên để xem chi tiết` : "Click tên để xem chi tiết"}
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm mới điểm</button>}
      />

      {state.kind === "ready" && items.length > 0 && (
        <div className="cms-filters is-stack">
          <input type="search" placeholder="Tìm tên điểm…" aria-label="Tìm tên điểm" value={q} onChange={(e) => setQ(e.target.value)} />
          <select aria-label="Lọc theo loại điểm" value={loai} onChange={(e) => setLoai(e.target.value)}>
            <option value="">Tất cả loại điểm</option>
            {LOAI_DIEM.map((l) => <option key={l.value} value={l.value}>{l.nhan}</option>)}
          </select>
          <select aria-label="Lọc theo thành phố" value={tp} onChange={(e) => setTp(e.target.value)}>
            <option value="">Tất cả thành phố</option>
            {dsThanhPho.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      )}

      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && items.length === 0 && (
        <EmptyBox text="Chưa có điểm nào — điểm là nơi đón, trả, tham quan, nghỉ, ăn; Chặng và Tour chọn điểm từ kho này." actionLabel="+ Thêm mới điểm" onAction={themMoi} />
      )}
      {state.kind === "ready" && items.length > 0 && dangLoc && loc.length === 0 && (
        <EmptyBox text="Không có điểm nào khớp bộ lọc" actionLabel="Bỏ lọc" onAction={boLoc} />
      )}
      {state.kind === "ready" && loc.length > 0 && (
        <>
        <div className="cms-table-wrap">
          <table className="admin-table">
            <thead><tr><th className="cms-hide-sm">Mã điểm</th><th className="cms-col-ten">Tên điểm</th><th>Loại điểm</th><th>Thành phố</th><th className="cms-num">Khoảng giá</th><th>Trạng thái</th><th className="cms-col-tt">Thao tác</th></tr></thead>
            <tbody>
              {pg.items.map((d) => (
                <tr key={d.id}>
                  <td className="cms-hide-sm"><span className="cms-ma">{d.ma}</span></td>
                  <td className="cms-col-ten"><Link className="cms-linkish" to={`/admin-v2/diem/${d.id}`}>{d.ten}</Link></td>
                  <td><TypeChip sac={SAC_LOAI_DIEM[d.loaiDiem] ?? "neutral"}>{NHAN_CHIP_LOAI_DIEM[d.loaiDiem] ?? d.loaiDiem}</TypeChip></td>
                  <td>{d.thanhPho}</td>
                  <td className="cms-mono cms-num">{khoangGia(d)}</td>
                  <td><StatusChip value={d.trangThai} /></td>
                  <td className="cms-col-tt">
                    <div className="cms-row-actions">
                      <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setForm({ sua: d })}>✏️ Sửa</button>
                      <button type="button" className="admin-btn-ghost" onClick={() => void dt.doi(d.id, () => diemApi.setStatus(d.id, d.trangThai === "hoat_dong" ? "ngung" : "hoat_dong", d.version))}>🔄 Đổi TT</button>
                      <LoiDong loi={dt.loi} id={d.id} />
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

      {form && <DiemForm sua={form.sua} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); bao("luu"); }} />}
    </>
  );
}
