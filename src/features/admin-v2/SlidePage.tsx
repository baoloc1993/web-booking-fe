import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { slideApi, type Slide } from "../../services/adminV2Api";
import { imageUrl } from "../../services/tourApi";
import { ConfirmDelete, CrumbList, EmptyBox, LoiDong, PageHead, PhanTrang, Skeleton, StatusChip, useChipKetQua, useCmsList, useGhi, useTrang } from "./cmsUi";
import { MSG_DA_XOA } from "./cmsLogic";
import { locSlide, phuDeSlide } from "./slideLogic";

// S36 — Danh sách Slide banner (vòng 28, AC-127). Nhóm sidebar "Quản lý website". Dữ liệu DÙNG CHUNG với /admin v1 và nuôi
// banner trang chủ: slide Hoạt động theo Vị trí. ↑/↓ đổi vị trí tại chỗ (tạm khoá khi đang lọc — vị trí chỉ có nghĩa trên cả danh sách).
export default function SlidePage() {
  const nav = useNavigate();
  const { state, reload } = useCmsList(slideApi.list);
  const ghi = useGhi();
  const { chip, bao } = useChipKetQua();
  const [tim, setTim] = useState("");
  const [xoa, setXoa] = useState<Slide | null>(null);
  const [loi, setLoi] = useState<{ id: string; msg: string } | null>(null);
  const dangRef = useRef(false); // khoá ĐỒNG BỘ: bấm ↑/↓ dồn chỉ gửi một request
  const [dangDoi, setDangDoi] = useState(false); // khoá nhìn thấy được: ↑ ↓ mờ trong lúc đổi
  // Danh sách server trả về sau khi đổi vị trí: thay thế tại chỗ, KHÔNG reload (reload đổi sang "Đang tải…" làm bảng biến mất, dogfood rushed vòng 28)
  const [saiKhac, setSaiKhac] = useState<Slide[] | null>(null);
  useEffect(() => { setSaiKhac(null); }, [state]);

  const tatCa = saiKhac ?? (state.kind === "ready" ? state.items : []);
  const hien = locSlide(tatCa, tim);
  const locDang = tim.trim() !== "";
  const pg = useTrang(hien, tim);
  const themMoi = () => nav("/admin-v2/slide-banner/moi");

  async function doiViTri(s: Slide, huong: "len" | "xuong") {
    if (dangRef.current) return;
    dangRef.current = true;
    setDangDoi(true);
    setLoi(null);
    const r = await ghi(() => slideApi.move(s.id, huong));
    dangRef.current = false;
    setDangDoi(false);
    if (r.ok) { setSaiKhac(r.value); return; }
    reload(); // danh sách đã cũ (người khác xoá/đổi): tải lại cho dòng hiện đúng
    setLoi({ id: s.id, msg: r.error.status === 404 ? MSG_DA_XOA : r.error.message });
  }

  return (
    <>
      <CrumbList muc="Slide banner" />
      <PageHead
        chip={chip}
        title="Slide banner"
        sub={state.kind === "ready" ? phuDeSlide(tatCa) : "Ảnh và chữ hiện trên banner trang chủ"}
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Thêm slide</button>}
      />

      {state.kind === "loading" && <Skeleton />}
      {state.kind === "error" && <EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} />}
      {state.kind === "ready" && tatCa.length === 0 && (
        <EmptyBox text="Chưa có slide nào — trang chủ sẽ không hiện banner. Thêm slide để hiện ảnh và chữ giới thiệu tour." actionLabel="+ Thêm slide" onAction={themMoi} />
      )}
      {state.kind === "ready" && tatCa.length > 0 && (
        <>
          <div className="cms-filters">
            <input type="search" placeholder="Tìm theo tên ảnh hoặc tiêu đề..." aria-label="Tìm slide" value={tim} onChange={(e) => setTim(e.target.value)} />
          </div>
          {hien.length === 0 ? (
            <EmptyBox text={`Không có slide nào khớp “${tim.trim()}”.`} actionLabel="Xoá ô tìm" onAction={() => setTim("")} />
          ) : (
            <>
              <div className="cms-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Vị trí</th><th>Ảnh</th><th className="cms-col-ten">Tên ảnh</th><th>Trạng thái</th><th>Người đăng</th><th className="cms-col-tt">Thao tác</th></tr></thead>
                  <tbody>
                    {pg.items.map((s) => {
                      const i = tatCa.indexOf(s); // vị trí hiển thị = thứ hạng trong cả danh sách (không phụ thuộc khoảng trống của thu_tu)
                      return (
                        <tr key={s.id}>
                          <td>{i + 1}</td>
                          <td><div className="cms-thumb">{s.anhUrl ? <img src={imageUrl(s.anhUrl)} alt={s.ten} loading="lazy" /> : "—"}</div></td>
                          <td className="cms-col-ten">{s.tenAnh}<br /><span className="cms-hint">{s.ten}</span></td>
                          <td><StatusChip value={s.trangThai} /></td>
                          <td>{s.nguoiDang}</td>
                          <td className="cms-col-tt">
                            <div className="cms-row-actions">
                              <button type="button" className="admin-btn-ghost" aria-label={`Đưa “${s.ten}” lên trên`} disabled={locDang || dangDoi || i === 0} title={locDang ? "Xoá ô tìm để đổi vị trí" : undefined} onClick={() => void doiViTri(s, "len")}>↑</button>
                              <button type="button" className="admin-btn-ghost" aria-label={`Đưa “${s.ten}” xuống dưới`} disabled={locDang || dangDoi || i === tatCa.length - 1} title={locDang ? "Xoá ô tìm để đổi vị trí" : undefined} onClick={() => void doiViTri(s, "xuong")}>↓</button>
                              <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => nav(`/admin-v2/slide-banner/${s.id}/sua`)}>Chỉnh sửa</button>
                              <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={() => setXoa(s)}>Xoá</button>
                              <LoiDong loi={loi} id={s.id} />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <PhanTrang pg={pg} />
            </>
          )}
          <p className="cms-hint">Banner trang chủ hiện các slide <b>Hoạt động</b> theo đúng thứ tự này.{locDang && " Đang lọc nên ↑ ↓ tạm khoá."}</p>
        </>
      )}

      {xoa && (
        <ConfirmDelete
          ten={xoa.ten}
          cau="Bạn có chắc muốn xoá slide banner này?"
          onCancel={() => setXoa(null)}
          onConfirm={async () => {
            const r = await ghi(() => slideApi.remove(xoa.id));
            // 404 = người khác đã xoá trước: coi như xong, tải lại
            if (!r.ok && r.error.status !== 404) return r.error.message;
            setXoa(null);
            reload();
            bao("xoa");
            return null;
          }}
        />
      )}
    </>
  );
}
