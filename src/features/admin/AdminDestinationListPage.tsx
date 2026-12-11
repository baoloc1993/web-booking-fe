import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { imageUrl } from "../../services/tourApi";
import {
  AdminAuthError,
  deleteDestination,
  fetchAdminDestinations,
  moveDestination,
  type AdminDestinationDetail,
} from "../../services/adminApi";
import "./admin.css";

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; data: AdminDestinationDetail[] };

// CRM "Điểm đến yêu thích" — bug fix: UI trang chủ có sẵn nhưng chưa có màn quản lý,
// dùng lại pattern AdminSlideListPage.
export default function AdminDestinationListPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [search, setSearch] = useState("");

  function load() {
    setState({ status: "loading" });
    fetchAdminDestinations()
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
    if (!confirm("Xoá điểm đến này? Không thể hoàn tác.")) return;
    try {
      await deleteDestination(id);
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
      const data = await moveDestination(id, huong);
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
  // mất nút đổi vị trí của dòng đó (phát hiện dogfood vai picky/tự tay).
  const total = state.status === "ok" ? state.data.length : 0;
  const rows = state.status === "ok"
    ? state.data
        .map((d, realIndex) => ({ d, realIndex }))
        .filter(({ d }) => d.thanhPho.toLowerCase().includes(search.toLowerCase()))
    : [];

  return (
    <div className="admin-shell wide">
      <div className="admin-topbar">
        <h1 className="admin-title" style={{ margin: 0 }}>Điểm đến yêu thích</h1>
        <div>
          <Link className="admin-btn-primary" to="/admin/destinations/new">+ Thêm điểm đến</Link>
        </div>
      </div>

      {state.status === "ok" && (
        <div className="admin-field">
          <input placeholder="Tìm theo tên thành phố" value={search} onChange={(e) => setSearch(e.target.value)} />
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
        <div className="admin-empty">Chưa có điểm đến nào</div>
      )}

      {state.status === "ok" && state.data.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Vị trí</th><th>Ảnh</th><th>Thành phố</th><th>Vùng</th><th>Số tour</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map(({ d, realIndex }) => (
                <tr key={d.id}>
                  <td>{d.thuTu}</td>
                  <td>{d.anhUrl ? <img src={imageUrl(d.anhUrl)} alt="" style={{ width: 48, height: 32, objectFit: "cover", borderRadius: 4 }} /> : "—"}</td>
                  <td>{d.thanhPho}</td>
                  <td>{d.vung}</td>
                  <td>{d.soTour}</td>
                  <td>
                    <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                      {realIndex > 0 && <button className="admin-btn-ghost" onClick={() => onMove(d.id, "len")} aria-label="Đổi lên trên">↑</button>}
                      {realIndex < total - 1 && <button className="admin-btn-ghost" onClick={() => onMove(d.id, "xuong")} aria-label="Đổi xuống dưới">↓</button>}
                      <Link className="admin-btn-ghost admin-btn-edit" to={`/admin/destinations/${d.id}/edit`}>Chỉnh sửa</Link>
                      <button className="admin-btn-ghost admin-btn-danger" onClick={() => onDelete(d.id)}>Xóa</button>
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
