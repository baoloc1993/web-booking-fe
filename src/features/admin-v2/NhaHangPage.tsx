import { useState } from "react";
import { Link } from "react-router-dom";
import { nhaHangApi, type NhaHang } from "../../services/adminV2Api";
import { CrumbList, EmptyBox, PageHead, Skeleton, StatusChip, TypeChip, useCmsList, LoiDong, PhanTrang, useChipKetQua, useDoiTrangThai, useTrang } from "./cmsUi";
import { loaiHinhNhan } from "./khoLogic";
import { sacLoaiHinh } from "./diemUi";
import NhaHangFormModal from "./NhaHangForm";

// S28 — Danh sách Nhà hàng (vòng 18, AC-76; khuôn vòng 22: không ô tìm, chip loại hình, Sửa · Đổi TT — Xoá ở trang chi tiết). Cột "Số món/set" đếm từ thực đơn khi đọc, không lưu bản sao.
export default function NhaHangPage() {
  const { state, reload } = useCmsList(nhaHangApi.list);
  const { chip, bao } = useChipKetQua();
  const dt = useDoiTrangThai(reload, bao);
  const [form, setForm] = useState<{ sua: NhaHang | null } | null>(null);

  const items = state.kind === "ready" ? state.items : [];
  const pg = useTrang(items, "");
  const themMoi = () => setForm({ sua: null });

  async function doiTT(n: NhaHang) {
    const sang = n.trangThai === "hoat_dong" ? "ngung" : "hoat_dong";
    if (sang === "ngung" && n.tourDung.length > 0 &&
        !window.confirm(`Đang có ${n.tourDung.length} tour dùng nhà hàng này làm add-on (${n.tourDung.slice(0, 3).map((t) => t.ten).join(", ")}${n.tourDung.length > 3 ? "…" : ""}). Tour vẫn giữ và đánh dấu "(đã ngừng)". Vẫn chuyển sang Ngừng?`)) return;
    await dt.doi(n.id, () => nhaHangApi.setStatus(n.id, sang, n.version));
  }

  return (
    <>
      <CrumbList nhom="Vận hành" muc="Nhà hàng" />
      <PageHead
        chip={chip}
        title="Danh sách Nhà hàng"
        sub="Click tên để xem chi tiết"
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm mới nhà hàng</button>}
      />

      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && items.length === 0 && <EmptyBox text="Chưa có nhà hàng nào — khai nhà hàng và thực đơn trước, rồi gắn làm add-on ở bước Add-on (bước 5) của wizard Tour." actionLabel="+ Thêm mới nhà hàng" onAction={themMoi} />}
      {state.kind === "ready" && items.length > 0 && (
        <>
        <div className="cms-table-wrap">
          <table className="admin-table">
            <thead><tr><th className="cms-col-ten">Tên nhà hàng</th><th>Thành phố</th><th>Loại hình</th><th>Số món/set</th><th>Trạng thái</th><th className="cms-col-tt"></th></tr></thead>
            <tbody>
              {pg.items.map((n) => (
                <tr key={n.id}>
                  <td className="cms-col-ten"><Link className="cms-linkish" to={`/admin-v2/nha-hang/${n.id}`}>{n.ten}</Link></td>
                  <td>{n.thanhPho}</td>
                  <td><TypeChip sac={sacLoaiHinh(n.loaiHinh)}>{loaiHinhNhan(n.loaiHinh)}</TypeChip></td>
                  <td className="cms-num">{n.soMon}</td>
                  <td><StatusChip value={n.trangThai} /></td>
                  <td className="cms-col-tt">
                    <div className="cms-row-actions">
                      <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setForm({ sua: n })}>Sửa</button>
                      <button type="button" className="admin-btn-ghost" onClick={() => void doiTT(n)}>Đổi TT</button>
                      <LoiDong loi={dt.loi} id={n.id} />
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

      {form && <NhaHangFormModal sua={form.sua} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); bao("luu"); }} />}
    </>
  );
}
