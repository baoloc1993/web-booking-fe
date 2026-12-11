import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { imageUrl } from "../../services/tourApi";
import {
  AdminAuthError,
  deleteSlide,
  fetchAdminSlides,
  moveSlide,
  type AdminSlideDetail,
} from "../../services/adminApi";
import "./admin.css";

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; data: AdminSlideDetail[] };

// S6 — Danh sách slide banner ở admin (context/PRD.md AC-18, AC-21, AC-22).
export default function AdminSlideListPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [search, setSearch] = useState("");

  function load() {
    setState({ status: "loading" });
    fetchAdminSlides()
      .then((data) => setState({ status: "ok", data }))
      .catch((err) => {
        if (err instanceof AdminAuthError) {
          navigate("/admin", { replace: true });
          return;
        }
        setState({ status: "error", message: err.message ?? "Không tải được dữ liệu" });
      });
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, []);

  async function onDelete(id: string) {
    if (!confirm("Xoá slide này? Không thể hoàn tác.")) return;
    try {
      await deleteSlide(id);
      load();
    } catch (err) {
      if (err instanceof AdminAuthError) {
        navigate("/admin", { replace: true });
        return;
      }
      alert(err instanceof Error ? err.message : "Không xoá được");
    }
  }

  async function onMove(id: string, huong: "len" | "xuong") {
    if (state.status !== "ok") return;
    try {
      const data = await moveSlide(id, huong);
      setState({ status: "ok", data });
    } catch (err) {
      if (err instanceof AdminAuthError) {
        navigate("/admin", { replace: true });
        return;
      }
      alert(err instanceof Error ? err.message : "Không đổi được vị trí");
    }
  }

  // Vị trí ↑/↓ phải tính theo thứ tự thật của TOÀN bộ danh sách (thuTu), không phải
  // theo chỉ số trong mảng đã lọc — lọc còn 1 dòng ở giữa danh sách không được làm
  // mất nút đổi vị trí của dòng đó (cùng lỗi phát hiện ở AdminDestinationListPage).
  const total = state.status === "ok" ? state.data.length : 0;
  const rows = state.status === "ok"
    ? state.data
        .map((s, realIndex) => ({ s, realIndex }))
        .filter(({ s }) => s.tenAnh.toLowerCase().includes(search.toLowerCase()))
    : [];

  return (
    <div className="admin-shell wide">
      <div className="admin-topbar">
        <h1 className="admin-title" style={{ margin: 0 }}>Slide banner</h1>
        <div>
          <Link className="admin-btn-primary" to="/admin/slides/new">+ Thêm slide</Link>
        </div>
      </div>

      {state.status === "ok" && (
        <div className="admin-field">
          <input placeholder="Tìm theo tên ảnh" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      )}

      {state.status === "loading" && <div className="admin-empty">Đang tải...</div>}

      {state.status === "error" && (
        <div className="admin-error-banner">
          {state.message}{" "}
          <button className="admin-btn-ghost" onClick={load}>Thử lại</button>
        </div>
      )}

      {state.status === "ok" && state.data.length === 0 && (
        <div className="admin-empty">Chưa có slide nào</div>
      )}

      {state.status === "ok" && state.data.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Vị trí</th><th>Ảnh</th><th>Tên ảnh</th><th>Trạng thái</th><th>Người đăng</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map(({ s, realIndex }) => (
                <tr key={s.id}>
                  <td>{realIndex + 1}</td>
                  <td>{s.anhUrl ? <img src={imageUrl(s.anhUrl)} alt="" style={{ width: 48, height: 32, objectFit: "cover", borderRadius: 4 }} /> : "—"}</td>
                  <td>{s.tenAnh}</td>
                  <td>{s.trangThai === "hoat_dong" ? "Đang hoạt động" : "Ngừng hoạt động"}</td>
                  <td>{s.nguoiDang}</td>
                  <td>
                    <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                      {realIndex > 0 && <button className="admin-btn-ghost" onClick={() => onMove(s.id, "len")} aria-label="Đổi lên trên">↑</button>}
                      {realIndex < total - 1 && <button className="admin-btn-ghost" onClick={() => onMove(s.id, "xuong")} aria-label="Đổi xuống dưới">↓</button>}
                      <Link className="admin-btn-ghost admin-btn-edit" to={`/admin/slides/${s.id}/edit`}>Chỉnh sửa</Link>
                      <button className="admin-btn-ghost admin-btn-danger" onClick={() => onDelete(s.id)}>Xóa</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
