import { useState } from "react";
import { Link } from "react-router-dom";
import { bangGiaApi, type BangGia } from "../../services/adminV2Api";
import {
  CrumbList, EmptyBox, PageHead, Skeleton, StatusChip, useCmsList, LoiDong, PhanTrang, useChipKetQua, useDoiTrangThai, useTrang } from "./cmsUi";
import BangGiaForm from "./BangGiaForm";
import { HetHanChip, vnd } from "./giaUi";

// S16 — Danh sách Bảng giá (vòng 15, AC-61). Lọc chạy ở client (vài trăm bản ghi là nhiều).
export default function BangGiaPage() {
  const { state, reload } = useCmsList(bangGiaApi.list);
  const { chip, bao } = useChipKetQua();
  const dt = useDoiTrangThai(reload, bao);
  const [form, setForm] = useState<{ sua: BangGia | null } | null>(null);

  const items = state.kind === "ready" ? state.items : [];
  const pg = useTrang(items, "");
  const themMoi = () => setForm({ sua: null });

  const doiTT = (b: BangGia) => dt.doi(b.id, () => bangGiaApi.setStatus(b.id, b.trangThai === "hoat_dong" ? "ngung" : "hoat_dong", b.version));

  return (
    <>
      <CrumbList nhom="Danh mục" muc="Bảng giá" />
      <PageHead
        chip={chip}
        title="Danh sách Bảng giá"
        sub={state.kind === "ready" ? "Click tên để xem chi tiết" : "Click tên để xem chi tiết"}
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm bảng giá</button>}
      />

      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && items.length === 0 && (
        <EmptyBox text="Chưa có bảng giá nào — bảng giá cho 3 mức giá (người lớn, trẻ em, em bé) theo dịch vụ và loại xe; Chặng dùng nó để tính tiền." actionLabel="+ Thêm bảng giá" onAction={themMoi} />
      )}
      {state.kind === "ready" && items.length > 0 && (
        <>
        <div className="cms-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th className="cms-col-ten">Tên bảng giá</th><th className="cms-hide-sm">Loại dịch vụ</th><th className="cms-hide-sm">Loại xe</th><th className="cms-num">Giá NL</th><th className="cms-num cms-hide-sm">Giá TE</th><th className="cms-num cms-hide-sm">Giá EB</th><th className="cms-col-tt"><span className="cms-sr">Thao tác</span></th></tr>
            </thead>
            <tbody>
              {pg.items.map((b) => (
                <tr key={b.id}>
                  <td className="cms-col-ten">
                    <Link className="cms-linkish" to={`/admin-v2/bang-gia/${b.id}`}>{b.ten}</Link>
                    <span className="cms-sub-dong"><StatusChip value={b.trangThai} /> <HetHanChip denNgay={b.denNgay} /></span>
                  </td>
                  <td className="cms-hide-sm">{b.dichVuTen}</td>
                  <td className="cms-hide-sm">{b.loaiXeTen}</td>
                  <td className="cms-num">{vnd(b.giaNl)}</td>
                  <td className="cms-num cms-hide-sm">{vnd(b.giaTe)}</td>
                  <td className="cms-num cms-hide-sm">{vnd(b.giaEb)}</td>
                  <td className="cms-col-tt">
                    <div className="cms-row-actions">
                      <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setForm({ sua: b })}>Sửa</button>
                      <button type="button" className="admin-btn-ghost" onClick={() => doiTT(b)}>Đổi TT</button>
<LoiDong loi={dt.loi} id={b.id} />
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

      {form && <BangGiaForm sua={form.sua} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); bao("luu"); }} />}
    </>
  );
}
