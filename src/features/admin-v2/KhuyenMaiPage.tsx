import { useState } from "react";
import { khuyenMaiApi, type KhuyenMai } from "../../services/adminV2Api";
import { ConfirmDelete, CrumbList, EmptyBox, PageHead, Skeleton, StatusChip, TypeChip, useCmsList, useGhi, LoiDong, PhanTrang, useChipKetQua, useDoiTrangThai, useTrang } from "./cmsUi";
import KhuyenMaiFormModal from "./KhuyenMaiForm";
import { demDangChay, kmDoiTuongNhan, kmGiaTri, kmLoaiNhan, ngayHienThi } from "./khoLogic";

// S30 — Danh sách Khuyến mại (vòng 18, AC-77). KHÔNG có màn chi tiết (đúng bản thiết kế). Chỉ là danh mục khai báo:
// chưa trừ tiền ở đâu, "Giới hạn lượt dùng" chỉ được lưu.
// Chưa tới ngày bắt đầu (so theo ngày local, chuỗi ISO so trực tiếp được) — để không ai tưởng "0 đang chạy" là lỗi
function sapDienRa(k: KhuyenMai): boolean {
  const h = new Date();
  const homNay = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
  return k.trangThai === "hoat_dong" && k.tuNgay > homNay;
}

export default function KhuyenMaiPage() {
  const { state, reload } = useCmsList(khuyenMaiApi.list);
  const ghi = useGhi();
  const { chip, bao } = useChipKetQua();
  const dt = useDoiTrangThai(reload, bao);
  const [form, setForm] = useState<{ sua: KhuyenMai | null } | null>(null);
  const [xoa, setXoa] = useState<KhuyenMai | null>(null);

  const items = state.kind === "ready" ? state.items : [];
  const pg = useTrang(items, "");
  const themMoi = () => setForm({ sua: null });

  const doiTT = (k: KhuyenMai) => dt.doi(k.id, () => khuyenMaiApi.setStatus(k.id, k.trangThai === "hoat_dong" ? "ngung" : "hoat_dong", k.version));

  return (
    <>
      <CrumbList nhom="Vận hành" muc="Khuyến mại" />
      <PageHead
        chip={chip}
        title="Danh sách Khuyến mại"
        sub={state.kind === "ready" ? `${demDangChay(items)} chương trình đang chạy` : "Chương trình khuyến mại"}
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm khuyến mại</button>}
      />

      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && items.length === 0 && <EmptyBox text="Chưa có chương trình khuyến mại nào — thêm chương trình giảm giá hoặc tặng dịch vụ (chỉ khai báo, chưa trừ tiền)." actionLabel="+ Thêm khuyến mại" onAction={themMoi} />}
      {state.kind === "ready" && items.length > 0 && (
        <>
          <div className="cms-table-wrap">
            <table className="admin-table">
              <thead><tr><th className="cms-col-ten">Tên chương trình</th><th>Mã KM</th><th>Loại</th><th>Giá trị</th><th>Đối tượng</th><th>Thời gian</th><th className="cms-col-tt">TT</th><th className="cms-col-tt"><span className="cms-sr">Thao tác</span></th></tr></thead>
              <tbody>
                {pg.items.map((k) => (
                  <tr key={k.id}>
                    <td className="cms-col-ten">{k.ten}</td>
                    <td>{k.ma ? <span className="cms-ma">{k.ma}</span> : <span className="cms-hint">Tự động</span>}</td>
                    <td><TypeChip sac={k.loai === "phan_tram" ? "blue" : k.loai === "so_tien_co_dinh" ? "success" : "neutral"}>{k.loai === "phan_tram" ? "Giảm %" : k.loai === "so_tien_co_dinh" ? "Giảm tiền" : kmLoaiNhan(k.loai)}</TypeChip></td>
                    <td style={k.loai === "tang_dich_vu" ? undefined : { whiteSpace: "nowrap" }}>{kmGiaTri(k)}</td>
                    <td>{kmDoiTuongNhan(k.doiTuong)}{k.doiTuong === "tour_cu_the" && k.tours.length > 0 && <span className="cms-hint"> — {k.tours.map((x) => x.ten).join(", ")}</span>}{k.doiTuong === "tuyen_cu_the" && k.tuyens.length > 0 && <span className="cms-hint"> — {k.tuyens.map((x) => x.ten).join(", ")}</span>}</td>
                    <td>{ngayHienThi(k.tuNgay)} → {ngayHienThi(k.denNgay)}{k.hetHan && <> <span className="cms-hint">(hết hạn)</span></>}{sapDienRa(k) && <> <span className="cms-hint">(sắp diễn ra)</span></>}</td>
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

      {form && <KhuyenMaiFormModal sua={form.sua} onXoa={(k) => setXoa(k)} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); bao("luu"); }} />}
      {xoa && (
        <ConfirmDelete
          ten={xoa.ten}
          onCancel={() => setXoa(null)}
          onConfirm={async () => {
            const r = await ghi(() => khuyenMaiApi.remove(xoa.id));
            if (!r.ok) return r.error.message;
            setXoa(null);
            setForm(null);
            reload();
            bao("xoa");
            return null;
          }}
        />
      )}
    </>
  );
}
