import { Link, useNavigate } from "react-router-dom";
import { tuyenApi, type Tuyen } from "../../services/adminV2Api";
import { CrumbList, EmptyBox, PageHead, Skeleton, StatusChip, useCmsList, LoiDong, PhanTrang, useChipKetQua, useDoiTrangThai, useTrang } from "./cmsUi";
import { ChamMau } from "./tuyenUi";
import "./cms22-tuyen-tour.css";

// S20 — Danh sách Tuyến (vòng 16, AC-66; vòng 22 AC-96/AC-98: khớp thiết kế — bỏ ô tìm, cột chấm màu · TÊN TUYẾN · SỐ CHẶNG · TRẠNG THÁI,
// thao tác "Sửa · Đổi TT", không nút Xoá trên dòng). Số nốt + tổng giá người lớn xem ở trang chi tiết.
export default function TuyenPage() {
  const navigate = useNavigate();
  const { state, reload } = useCmsList(tuyenApi.list);
  const { chip, bao } = useChipKetQua();
  const dt = useDoiTrangThai(reload, bao);

  const items = state.kind === "ready" ? state.items : [];
  const pg = useTrang(items, "");
  const themMoi = () => navigate("/admin-v2/tuyen/moi");

  const doiTT = (t: Tuyen) => dt.doi(t.id, () => tuyenApi.setStatus(t.id, t.trangThai === "hoat_dong" ? "ngung" : "hoat_dong", t.version));

  return (
    <>
      <CrumbList nhom="Danh mục" muc="Tuyến & Nốt" />
      <PageHead
        chip={chip}
        title="Danh sách Tuyến"
        sub="Click tên để xem chi tiết"
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm mới tuyến</button>}
      />

      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && items.length === 0 && (
        <EmptyBox text="Chưa có tuyến nào — tuyến xâu các Chặng theo thứ tự và có Nốt xuất phát; Tour ghép từ các tuyến." actionLabel="+ Thêm mới tuyến" onAction={themMoi} />
      )}
      {state.kind === "ready" && items.length > 0 && (
        <>
        <div className="cms-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th className="cms-col-cham"><span className="cms-sr">Màu tuyến</span></th><th className="cms-col-ten">Tên tuyến</th><th className="cms-num">Số chặng</th><th>Trạng thái</th><th className="cms-col-tt"><span className="cms-sr">Thao tác</span></th></tr>
            </thead>
            <tbody>
              {pg.items.map((t) => (
                <tr key={t.id}>
                  <td className="cms-col-cham"><ChamMau mau={t.mau} /></td>
                  <td className="cms-col-ten"><Link className="cms-linkish" to={`/admin-v2/tuyen/${t.id}`}>{t.ten}</Link></td>
                  <td className="cms-num">{t.soChang}</td>
                  <td><StatusChip value={t.trangThai} /></td>
                  <td className="cms-col-tt">
                    <div className="cms-row-actions">
                      <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => navigate(`/admin-v2/tuyen/${t.id}/sua`)}>Sửa</button>
                      <button type="button" className="admin-btn-ghost" onClick={() => doiTT(t)}>Đổi TT</button>
                      <LoiDong loi={dt.loi} id={t.id} />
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
    </>
  );
}
