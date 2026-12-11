import { useState } from "react";
import { Link } from "react-router-dom";
import { khachSanApi, type KhachSan } from "../../services/adminV2Api";
import { CrumbList, EmptyBox, PageHead, Skeleton, StatusChip, TypeChip, useCmsList, LoiDong, PhanTrang, useChipKetQua, useDoiTrangThai, useTrang } from "./cmsUi";
import KhachSanFormModal from "./KhachSanForm";
import { nguonOtaNhan } from "./khoLogic";
import { Sao } from "./khoUi";
import { sacDongBoOta } from "./diemUi";

// S26 — Danh sách Khách sạn (vòng 18, AC-75; khuôn vòng 22: không ô tìm, chip đồng bộ OTA, Sửa · Đổi TT — Xoá ở trang chi tiết).
export default function KhachSanPage() {
  const { state, reload } = useCmsList(khachSanApi.list);
  const { chip, bao } = useChipKetQua();
  const dt = useDoiTrangThai(reload, bao);
  const [form, setForm] = useState<{ sua: KhachSan | null } | null>(null);

  const items = state.kind === "ready" ? state.items : [];
  const pg = useTrang(items, "");
  const themMoi = () => setForm({ sua: null });

  // Chuyển Ngừng khi đang có Tour dùng: CẢNH BÁO, vẫn cho — hỏi trước để người dùng biết hậu quả
  async function doiTT(k: KhachSan) {
    const sang = k.trangThai === "hoat_dong" ? "ngung" : "hoat_dong";
    if (sang === "ngung" && k.tourDung.length > 0 &&
        !window.confirm(`Đang có ${k.tourDung.length} tour dùng khách sạn này làm add-on (${k.tourDung.slice(0, 3).map((t) => t.ten).join(", ")}${k.tourDung.length > 3 ? "…" : ""}). Tour vẫn giữ và đánh dấu "(đã ngừng)". Vẫn chuyển sang Ngừng?`)) return;
    await dt.doi(k.id, () => khachSanApi.setStatus(k.id, sang, k.version));
  }

  return (
    <>
      <CrumbList nhom="Vận hành" muc="Khách sạn" />
      <PageHead
        chip={chip}
        title="Danh sách Khách sạn"
        sub="Click tên để xem chi tiết"
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm mới khách sạn</button>}
      />

      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && items.length === 0 && <EmptyBox text="Chưa có khách sạn nào — khai khách sạn trước, rồi gắn làm add-on ở bước Add-on (bước 5) của wizard Tour." actionLabel="+ Thêm mới khách sạn" onAction={themMoi} />}
      {state.kind === "ready" && items.length > 0 && (
        <>
          <div className="cms-table-wrap">
            <table className="admin-table">
              <thead><tr><th className="cms-col-ten">Tên khách sạn</th><th>Thành phố</th><th>Sao</th><th>Nguồn OTA</th><th>Đồng bộ OTA</th><th>Trạng thái</th><th className="cms-col-tt"></th></tr></thead>
              <tbody>
                {pg.items.map((k) => (
                  <tr key={k.id}>
                    <td className="cms-col-ten"><Link className="cms-linkish" to={`/admin-v2/khach-san/${k.id}`}>{k.ten}</Link></td>
                    <td>{k.thanhPho}</td>
                    <td><Sao n={k.hangSao} /></td>
                    <td>{nguonOtaNhan(k.nguonOta)}</td>
                    <td><TypeChip sac={sacDongBoOta(k.dongBoOta)}>{k.dongBoOta}</TypeChip></td>
                    <td><StatusChip value={k.trangThai} /></td>
                    <td className="cms-col-tt">
                      <div className="cms-row-actions">
                        <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setForm({ sua: k })}>Sửa</button>
                        <button type="button" className="admin-btn-ghost" onClick={() => void doiTT(k)}>Đổi TT</button>
                        <LoiDong loi={dt.loi} id={k.id} />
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

      {form && <KhachSanFormModal sua={form.sua} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); bao("luu"); }} />}
    </>
  );
}
