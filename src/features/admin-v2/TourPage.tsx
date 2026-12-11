import { Link, useNavigate } from "react-router-dom";
import { tourApi } from "../../services/adminV2Api";
import { CrumbList, EmptyBox, PageHead, Skeleton, StatusChip, useCmsList, PhanTrang, useChipKetQua, useTrang } from "./cmsUi";
import { ngayDem } from "./tourLogic";
import "./cms22-tuyen-tour.css";

// S23 — Danh sách Tour v2 (vòng 17, AC-70; vòng 22 AC-96/AC-98: khớp thiết kế — bỏ ô tìm, cột ảnh bìa không tên,
// thao tác chỉ "Sửa"; Xoá nằm ở đầu trang chi tiết). Tour = khung (thông tin · thời gian · giá · add-on) + nội dung dựng từ các Tuyến.
export default function TourPage() {
  const navigate = useNavigate();
  const { state, reload } = useCmsList(tourApi.list);
  const { chip } = useChipKetQua();

  const items = state.kind === "ready" ? state.items : [];
  const pg = useTrang(items, "");
  const themMoi = () => navigate("/admin-v2/tour/moi");

  return (
    <>
      <CrumbList nhom="Vận hành" muc="Tour" />
      <PageHead
        chip={chip}
        title="Danh sách Tour"
        sub="Click tên tour để xem chi tiết"
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm mới tour</button>}
      />

      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && items.length === 0 && (
        <EmptyBox text="Chưa có tour nào — tour là sản phẩm bạn bán, ghép từ Tuyến, Bảng giá, Điểm và các add-on." actionLabel="+ Thêm mới tour" onAction={themMoi} />
      )}
      {state.kind === "ready" && items.length > 0 && (
        <>
        <div className="cms-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th className="cms-hide-sm cms-col-anh"><span className="cms-sr">Ảnh bìa</span></th><th className="cms-col-ten">Tên tour</th><th className="cms-hide-sm cms-num">Số tuyến</th><th>Ngày/Đêm</th><th>Trạng thái</th><th className="cms-col-tt"><span className="cms-sr">Thao tác</span></th></tr>
            </thead>
            <tbody>
              {pg.items.map((t) => (
                <tr key={t.id}>
                  <td className="cms-hide-sm cms-col-anh">
                    <div className="cms-thumb">{t.anhBiaUrl ? <img src={t.anhBiaUrl} alt="" loading="lazy" /> : "—"}</div>
                  </td>
                  <td className="cms-col-ten"><Link className="cms-linkish" to={`/admin-v2/tour/${t.id}`}>{t.ten}</Link></td>
                  <td className="cms-hide-sm cms-num">{t.soTuyen}</td>
                  <td>{ngayDem(t.soNgay, t.soDem)}</td>
                  <td><StatusChip value={t.trangThai} /></td>
                  <td className="cms-col-tt">
                    <div className="cms-row-actions">
                      <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => navigate(`/admin-v2/tour/${t.id}/sua`)}>Sửa</button>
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
